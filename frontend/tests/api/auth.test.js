import { test, expect, beforeEach } from 'vitest'
import { resetMockDbForTests, getMockDb } from '@/api/mock/store'
import { setMockLatency, setMockFailureRate } from '@/api/mock/latency'
import { DEMO_PASSWORD, DEMO_BACKUP_CODES } from '@/mocks/seed/users'
import api from '@/api'

beforeEach(() => {
  setMockLatency(0)
  setMockFailureRate(0)
  resetMockDbForTests()
})

const SECRET_KEYS = ['hash', 'salt', 'secret', 'pendingSecret', 'backupCodeHashes', 'password']
function expectNoSecrets(value) {
  const json = JSON.stringify(value)
  for (const k of SECRET_KEYS) expect(json).not.toContain(`"${k}"`)
}

test('seeded teacher logs in with username and the demo password, next step is 2FA', async () => {
  const res = await api.auth.login('teacher01', DEMO_PASSWORD)
  expect(res.status).toBe('ok')
  expect(res.next).toBe('two_factor')
  expect(res.user.id).toBe('u-t01')
  expectNoSecrets(res)
})

test('username is case-insensitive and trimmed', async () => {
  expect((await api.auth.login('  Teacher01 ', DEMO_PASSWORD)).status).toBe('ok')
})

test('wrong password and unknown user give the same answer', async () => {
  expect(await api.auth.login('teacher01', 'wrong1234')).toEqual({ status: 'invalid' })
  expect(await api.auth.login('nobody', 'wrong1234')).toEqual({ status: 'invalid' })
})

test('5 wrong passwords lock the account for 15 minutes, even the right password is refused', async () => {
  for (let i = 0; i < 4; i += 1) expect((await api.auth.login('teacher01', 'wrong1234')).status).toBe('invalid')
  expect(await api.auth.login('teacher01', 'wrong1234')).toEqual({ status: 'locked', minutes: 15 })
  expect((await api.auth.login('teacher01', DEMO_PASSWORD)).status).toBe('locked')
})

test('a successful login clears the failure counter', async () => {
  for (let i = 0; i < 4; i += 1) await api.auth.login('teacher01', 'wrong1234')
  expect((await api.auth.login('teacher01', DEMO_PASSWORD)).status).toBe('ok')
  for (let i = 0; i < 4; i += 1) expect((await api.auth.login('teacher01', 'wrong1234')).status).toBe('invalid')
})

test('disabled account with the right password is told it is disabled', async () => {
  expect(await api.auth.login('teacher19', DEMO_PASSWORD)).toEqual({ status: 'disabled' })
  expect(await api.auth.login('teacher19', 'wrong1234')).toEqual({ status: 'invalid' })
})

test('first login: change password, then set up 2FA, then logged in', async () => {
  const res = await api.auth.login('teacher12', DEMO_PASSWORD)
  expect(res.next).toBe('change_password')
  await expect(api.auth.changePassword('u-t12', 'short1')).rejects.toMatchObject({ code: 'VALIDATION', message: 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัว' })
  await expect(api.auth.changePassword('u-t12', DEMO_PASSWORD)).rejects.toMatchObject({ code: 'VALIDATION', message: 'รหัสผ่านใหม่ต้องไม่ซ้ำรหัสผ่านเดิม' })
  expect(await api.auth.changePassword('u-t12', 'NewPass2569')).toEqual({ next: 'setup_2fa' })
  const setup = await api.auth.startTwoFactorSetup('u-t12')
  expect(setup.secret).toMatch(/^[A-Z2-7]{16}$/)
  expect(setup.otpauthUrl).toBe(`otpauth://totp/BNCC-PA:teacher12?secret=${setup.secret}&issuer=BNCC-PA`)
  expect(await api.auth.confirmTwoFactorSetup('u-t12', '000000')).toEqual({ ok: false, backupCodes: [] })
  expect(await api.auth.confirmTwoFactorSetup('u-t12', '123456')).toEqual({ ok: true, backupCodes: [] })
  const again = await api.auth.login('teacher12', 'NewPass2569')
  expect(again.next).toBe('two_factor')
  expect(await api.auth.verifyTwoFactor('u-t12', '123456')).toBe(true)
})

test('2FA setup cannot be restarted once enabled', async () => {
  await expect(api.auth.startTwoFactorSetup('u-t01')).rejects.toMatchObject({ code: 'CONFLICT' })
})

test('admin gets 10 backup codes after 2FA setup and each works once', async () => {
  const db = getMockDb()
  db.update('credentials', 'u-admin', { twoFactorEnabled: false, secret: null })
  await api.auth.startTwoFactorSetup('u-admin')
  const { ok, backupCodes } = await api.auth.confirmTwoFactorSetup('u-admin', '123456')
  expect(ok).toBe(true)
  expect(backupCodes).toHaveLength(10)
  expect(await api.auth.verifyTwoFactor('u-admin', backupCodes[0])).toBe(true)
  expect(await api.auth.verifyTwoFactor('u-admin', backupCodes[0])).toBe(false)
  expectNoSecrets(db.all('users'))
})

test('seeded admin backup code works once; teachers cannot use backup codes', async () => {
  expect(await api.auth.verifyTwoFactor('u-admin', DEMO_BACKUP_CODES[0])).toBe(true)
  expect(await api.auth.verifyTwoFactor('u-admin', DEMO_BACKUP_CODES[0])).toBe(false)
  expect(await api.auth.verifyTwoFactor('u-t01', DEMO_BACKUP_CODES[1])).toBe(false)
  expect(await api.auth.verifyTwoFactor('u-t01', '000000')).toBe(false)
})

test('HR resets a teacher password: temp password works once and forces a change; audit is written', async () => {
  const { tempPassword } = await api.auth.resetPassword('u-hr', 'u-t01')
  expect(tempPassword).toMatch(/^\S{10}$/)
  expect((await api.auth.login('teacher01', DEMO_PASSWORD)).status).toBe('invalid')
  expect((await api.auth.login('teacher01', tempPassword)).next).toBe('change_password')
  const log = getMockDb().all('auditLogs').at(-1)
  expect(log).toMatchObject({ actorId: 'u-hr', action: 'auth.reset_password' })
  expect(log.detail).toContain('ครูสมมติ ก.')
  expect(log.detail).not.toContain(tempPassword)
})

test('HR resets 2FA: next login goes to 2FA setup', async () => {
  await api.auth.resetTwoFactor('u-hr', 'u-t01')
  expect((await api.auth.login('teacher01', DEMO_PASSWORD)).next).toBe('setup_2fa')
  expect(getMockDb().all('auditLogs').at(-1)).toMatchObject({ actorId: 'u-hr', action: 'auth.reset_2fa' })
})

test('HR cannot reset an admin; nobody resets themselves', async () => {
  await expect(api.auth.resetPassword('u-hr', 'u-admin')).rejects.toMatchObject({ code: 'FORBIDDEN' })
  await expect(api.auth.resetTwoFactor('u-hr', 'u-hr')).rejects.toMatchObject({ code: 'FORBIDDEN' })
  await expect(api.auth.resetPassword('u-admin', 'u-admin')).rejects.toMatchObject({ code: 'FORBIDDEN' })
  await expect(api.auth.resetPassword('u-t01', 'u-t02')).rejects.toMatchObject({ code: 'FORBIDDEN' })
  expect((await api.auth.resetPassword('u-admin', 'u-hr')).tempPassword).toBeTruthy()
})

test('reset unlocks a locked account', async () => {
  for (let i = 0; i < 5; i += 1) await api.auth.login('teacher01', 'wrong1234')
  const { tempPassword } = await api.auth.resetPassword('u-hr', 'u-t01')
  expect((await api.auth.login('teacher01', tempPassword)).status).toBe('ok')
})

test('listAccounts joins public credential info without secrets', async () => {
  const rows = await api.auth.listAccounts({ q: 'ครูสมมติ ก' })
  expect(rows[0]).toMatchObject({ id: 'u-t01', username: 'teacher01', hasPassword: true, twoFactorEnabled: true, mustChangePassword: false, locked: false })
  const all = await api.auth.listAccounts({})
  expect(all.find((r) => r.id === 'u-t12')).toMatchObject({ mustChangePassword: true, twoFactorEnabled: false })
  expect((await api.auth.listAccounts({ q: 'teacher12' }))[0].id).toBe('u-t12')
  expectNoSecrets(all)
})

test('a user created by admin has a username and no password until a temp one is issued', async () => {
  const saved = await api.admin.saveUser({ name: 'ครูใหม่ สมมติ', email: 'teacher01@other.example', roles: ['teacher'], standing: 'none', departmentId: 'd-it', type: 'internal' })
  const row = (await api.auth.listAccounts({ q: 'ครูใหม่' }))[0]
  expect(row).toMatchObject({ id: saved.id, username: 'teacher01-2', hasPassword: false })
  expect((await api.auth.login('teacher01-2', DEMO_PASSWORD)).status).toBe('invalid')
  const { tempPassword } = await api.auth.resetPassword('u-admin', saved.id)
  expect((await api.auth.login('teacher01-2', tempPassword)).next).toBe('change_password')
})

test('demo accounts carry usernames; the not-found demo is gone and first-login exists', async () => {
  const list = await api.auth.listDemoAccounts()
  expect(list.map((a) => a.key)).toEqual(['teacher-a', 'teacher-b', 'teacher-c', 'teacher-e', 'first-login', 'director', 'external', 'hr', 'admin'])
  expect(list.find((a) => a.key === 'admin').username).toBe('admin')
  expectNoSecrets(list)
})
