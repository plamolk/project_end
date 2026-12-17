import { test, expect } from 'vitest'
import { passwordProblem, generateTempPassword, generateBackupCodes, generateTotpSecret, hashPassword, canResetAccount } from '@/domain/password'

test('password rules: length 8, letter and digit', () => {
  expect(passwordProblem('abc123')).toBe('รหัสผ่านต้องยาวอย่างน้อย 8 ตัว')
  expect(passwordProblem('abcdefgh')).toBe('รหัสผ่านต้องมีทั้งตัวอักษรและตัวเลข')
  expect(passwordProblem('12345678')).toBe('รหัสผ่านต้องมีทั้งตัวอักษรและตัวเลข')
  expect(passwordProblem('abcd1234')).toBeNull()
  expect(passwordProblem('รหัสผ่าน2569')).toBeNull()
})

test('temp passwords pass the rules and differ', () => {
  const a = generateTempPassword()
  expect(passwordProblem(a)).toBeNull()
  expect(a).not.toBe(generateTempPassword())
})

test('backup codes: 10 unique ABCD-EFGH without I or O', () => {
  const codes = generateBackupCodes(10)
  expect(codes).toHaveLength(10)
  expect(new Set(codes).size).toBe(10)
  codes.forEach((c) => expect(c).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/))
})

test('TOTP secret is 16 base32 characters', () => {
  expect(generateTotpSecret()).toMatch(/^[A-Z2-7]{16}$/)
})

test('hashPassword depends on salt', () => {
  expect(hashPassword('Demo1234', 's1')).not.toBe(hashPassword('Demo1234', 's2'))
  expect(hashPassword('Demo1234', 's1')).toBe(hashPassword('Demo1234', 's1'))
})

test('who may reset whom', () => {
  const hr = { id: 'u-hr', roles: ['hr'] }
  const admin = { id: 'u-admin', roles: ['admin'] }
  expect(canResetAccount(hr, { id: 'u-t01', roles: ['teacher'] })).toBe(true)
  expect(canResetAccount(hr, { id: 'u-admin', roles: ['admin'] })).toBe(false)
  expect(canResetAccount(hr, hr)).toBe(false)
  expect(canResetAccount(admin, { id: 'u-hr', roles: ['hr'] })).toBe(true)
  expect(canResetAccount(admin, admin)).toBe(false)
  expect(canResetAccount({ id: 'u-t01', roles: ['teacher'] }, { id: 'u-t02', roles: ['teacher'] })).toBe(false)
})
