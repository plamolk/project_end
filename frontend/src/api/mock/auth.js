// api โหมดข้อมูลสมมติ · เข้าสู่ระบบ
import { withLatency } from './latency'
import { isCommitteeComplete } from '@/domain/committee'
import { getMockDb } from './store'
import { POLICY } from '@/config/policy'
import { ApiError } from '../errors'
import { audit } from './admin'
import { passwordProblem, generateTempPassword, generateBackupCodes, generateTotpSecret, newSalt, hashPassword, hashBackupCode, canResetAccount } from '@/domain/password'

export const listDemoAccounts = withLatency(() => {
  const db = getMockDb()
  return db.all('demoAccounts').map((a) => ({ key: a.id, label: a.label, description: a.description, username: db.get('credentials', a.userId)?.username || '' }))
})

const nextStep = (c) => (c.mustChangePassword ? 'change_password' : !c.twoFactorEnabled ? 'setup_2fa' : 'two_factor')
const credOf = (db, userId) => {
  const c = db.get('credentials', userId)
  if (!c) throw new ApiError('NOT_FOUND', 'ไม่พบบัญชีนี้')
  return c
}

/** ชื่อผู้ใช้ + รหัสผ่าน · ผิดกี่แบบก็ตอบเหมือนกัน · ผิดครบ POLICY.loginMaxAttempts ครั้งล็อกชั่วคราว */
export const login = withLatency((username, password) => {
  const db = getMockDb()
  const name = String(username || '').trim().toLowerCase()
  const c = name ? db.find('credentials', (x) => x.username === name)[0] : null
  if (!c || !c.hash) return { status: 'invalid' }
  const now = Date.now()
  if (c.lockedUntil && Date.parse(c.lockedUntil) > now) return { status: 'locked', minutes: Math.ceil((Date.parse(c.lockedUntil) - now) / 60000) }
  if (hashPassword(String(password || ''), c.salt) !== c.hash) {
    const failed = (c.failedCount || 0) + 1
    if (failed >= POLICY.loginMaxAttempts) {
      db.update('credentials', c.id, { failedCount: 0, lockedUntil: new Date(now + POLICY.loginLockMinutes * 60000).toISOString() })
      return { status: 'locked', minutes: POLICY.loginLockMinutes }
    }
    db.update('credentials', c.id, { failedCount: failed, lockedUntil: null })
    return { status: 'invalid' }
  }
  const user = db.get('users', c.id)
  if (!user || user.status === 'disabled') return { status: 'disabled' }
  db.update('credentials', c.id, { failedCount: 0, lockedUntil: null })
  if (user.status === 'never_logged_in') db.update('users', user.id, { status: 'active' })
  return { status: 'ok', user: db.get('users', user.id), next: nextStep(db.get('credentials', c.id)) }
})

/** ตั้งรหัสผ่านใหม่ (ครั้งแรกหรือหลังถูกรีเซ็ต) */
export const changePassword = withLatency((userId, newPassword) => {
  const db = getMockDb()
  const c = credOf(db, userId)
  const problem = passwordProblem(newPassword)
  if (problem) throw new ApiError('VALIDATION', problem)
  if (c.hash && hashPassword(newPassword, c.salt) === c.hash) throw new ApiError('VALIDATION', 'รหัสผ่านใหม่ต้องไม่ซ้ำรหัสผ่านเดิม')
  const salt = newSalt()
  const saved = db.update('credentials', userId, { salt, hash: hashPassword(newPassword, salt), mustChangePassword: false })
  return { next: saved.twoFactorEnabled ? 'two_factor' : 'setup_2fa' }
})

const ISSUER = 'BNCC-PA'

/** เริ่มตั้งค่า Google Authenticator · คืน secret และลิงก์ otpauth สำหรับ QR */
export const startTwoFactorSetup = withLatency((userId) => {
  const db = getMockDb()
  const c = credOf(db, userId)
  if (c.twoFactorEnabled) throw new ApiError('CONFLICT', 'บัญชีนี้ตั้งค่ายืนยันตัวตนสองชั้นแล้ว')
  const secret = generateTotpSecret()
  db.update('credentials', userId, { pendingSecret: secret })
  return { secret, accountLabel: c.username, otpauthUrl: `otpauth://totp/${ISSUER}:${encodeURIComponent(c.username)}?secret=${secret}&issuer=${ISSUER}` }
})

/** ยืนยันรหัส 6 หลักครั้งแรก · แอดมินได้รหัสสำรอง (แสดงครั้งเดียว) */
export const confirmTwoFactorSetup = withLatency((userId, code) => {
  const db = getMockDb()
  const c = credOf(db, userId)
  if (!c.pendingSecret) throw new ApiError('CONFLICT', 'เริ่มตั้งค่าใหม่อีกครั้ง')
  if (String(code || '').trim() !== POLICY.mockTwoFactorCode) return { ok: false, backupCodes: [] }
  const admin = db.get('users', userId)?.roles.includes('admin')
  const backupCodes = admin ? generateBackupCodes() : []
  db.update('credentials', userId, { twoFactorEnabled: true, secret: c.pendingSecret, pendingSecret: null, backupCodeHashes: backupCodes.map(hashBackupCode) })
  return { ok: true, backupCodes }
})

/** ตรวจรหัส 6 หลัก (ทุกบทบาท) · แอดมินใช้รหัสสำรองแทนได้ครั้งละหนึ่งรหัส */
export const verifyTwoFactor = withLatency((userId, code) => {
  const db = getMockDb()
  const c = db.get('credentials', userId)
  if (!c?.twoFactorEnabled) return false
  const value = String(code || '').trim().toUpperCase()
  if (value === POLICY.mockTwoFactorCode) return true
  if (!db.get('users', userId)?.roles.includes('admin') || !/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(value)) return false
  const h = hashBackupCode(value)
  if (!c.backupCodeHashes.includes(h)) return false
  db.update('credentials', userId, { backupCodeHashes: c.backupCodeHashes.filter((x) => x !== h) })
  return true
})

function accountRow(db, u) {
  const c = db.get('credentials', u.id) || {}
  return {
    id: u.id, name: u.name, username: c.username || '', roles: [...u.roles], status: u.status,
    departmentName: db.get('departments', u.departmentId)?.name || '',
    hasPassword: Boolean(c.hash), twoFactorEnabled: Boolean(c.twoFactorEnabled), mustChangePassword: Boolean(c.mustChangePassword),
    locked: Boolean(c.lockedUntil && Date.parse(c.lockedUntil) > Date.now()),
  }
}

/** รายชื่อบัญชีสำหรับหน้ารีเซ็ต (ไม่มีข้อมูลลับ) */
export const listAccounts = withLatency(({ q = '' } = {}) => {
  const db = getMockDb()
  const query = String(q).trim().toLowerCase()
  return db.all('users').map((u) => accountRow(db, u)).filter((r) => !query || r.name.toLowerCase().includes(query) || r.username.includes(query))
})

/** ข้อมูลบัญชีคนเดียว (ลิ้นชักผู้ใช้ของแอดมิน) */
export const getAccount = withLatency((userId) => {
  const db = getMockDb()
  const u = db.get('users', userId)
  if (!u) throw new ApiError('NOT_FOUND', 'ไม่พบบัญชีนี้')
  return accountRow(db, u)
})

function guardReset(db, actorId, userId) {
  const actor = db.get('users', actorId)
  const target = db.get('users', userId)
  if (!target) throw new ApiError('NOT_FOUND', 'ไม่พบบัญชีนี้')
  if (!canResetAccount(actor, target)) throw new ApiError('FORBIDDEN', 'ไม่มีสิทธิ์รีเซ็ตบัญชีนี้')
  return target
}

/** ออกรหัสผ่านชั่วคราว (แสดงครั้งเดียว) · บังคับเปลี่ยนเมื่อเข้าครั้งถัดไป · ปลดล็อก */
export const resetPassword = withLatency((actorId, userId) => {
  const db = getMockDb()
  const target = guardReset(db, actorId, userId)
  const tempPassword = generateTempPassword()
  const salt = newSalt()
  db.update('credentials', userId, { salt, hash: hashPassword(tempPassword, salt), mustChangePassword: true, failedCount: 0, lockedUntil: null })
  audit(db, 'auth.reset_password', `ออกรหัสผ่านชั่วคราวให้ ${target.name}`, actorId)
  return { tempPassword }
})

/** ล้าง Google Authenticator · เข้าครั้งถัดไปต้องตั้งค่าใหม่ */
export const resetTwoFactor = withLatency((actorId, userId) => {
  const db = getMockDb()
  const target = guardReset(db, actorId, userId)
  db.update('credentials', userId, { twoFactorEnabled: false, secret: null, pendingSecret: null, backupCodeHashes: [] })
  audit(db, 'auth.reset_2fa', `รีเซ็ตการยืนยันตัวตนสองชั้นของ ${target.name}`, actorId)
  return true
})

export const getUser = withLatency((userId) => getMockDb().get('users', userId) || null)

/** ล้างข้อมูลตัวอย่างกลับเป็นค่าเริ่มต้น (มีเฉพาะโหมดข้อมูลสมมติ) */
export const resetDemoData = withLatency(() => { getMockDb().reset(); return true })

/** จำนวนงานค้างต่อบทบาท (ใช้บนหน้าเลือกบทบาท) */
export const pendingCounts = withLatency((userId) => {
  const db = getMockDb()
  const user = db.get('users', userId)
  if (!user) return {}
  const open = db.find('rounds', (r) => r.status === 'open')[0]
  const out = {}
  if (user.roles.includes('teacher') && open) {
    const pa = db.find('paAgreements', (p) => p.userId === userId && p.fiscalYear === open.fiscalYear)[0]
    const ev = db.find('salaryEvaluations', (e) => e.userId === userId && e.roundId === open.id)[0]
    out.teacher = (pa && pa.status === 'draft') || (ev && ['not_open', 'draft'].includes(ev.status)) ? 1 : 0
  }
  if (user.roles.includes('evaluator')) {
    const visible = new Set(db.all('salaryEvaluations').filter((e) => e.roundId === open?.id && ['submitted', 'locked'].includes(e.status)).map((e) => e.id))
    const complete = (evaluationId) => isCommitteeComplete(db.find('assignments', (x) => x.evaluationId === evaluationId))
    out.evaluator = db.all('assignments').filter((a) => a.evaluatorId === userId && visible.has(a.evaluationId) && a.status !== 'confirmed' && complete(a.evaluationId)).length
  }
  return out
})

/** เบราว์เซอร์ยังเก็บข้อมูลได้ไหม (พื้นที่เต็ม หรือโหมดที่เก็บไม่ได้ → false) */
export const isStoragePersistent = () => getMockDb().persistent

/** แจ้งเมื่อข้อมูลเปลี่ยน · คืนฟังก์ชันยกเลิก */
export const onDataChange = (fn) => getMockDb().onChange(fn)
