// กติการหัสผ่าน รหัสชั่วคราว รหัสสำรอง และสิทธิ์รีเซ็ต (README 6.1 · มติ 17 ธ.ค.)
import { sha256 } from '@/utils/sha256'
import { POLICY } from '@/config/policy'

const LETTER = /[A-Za-z\u0E01-\u0E2E]/
const DIGIT = /[0-9]/

/** @returns {string|null} ข้อความปัญหา หรือ null ถ้าใช้ได้ */
export function passwordProblem(password) {
  const pw = String(password || '')
  if (pw.length < POLICY.passwordMinLength) return `รหัสผ่านต้องยาวอย่างน้อย ${POLICY.passwordMinLength} ตัว`
  if (!LETTER.test(pw) || !DIGIT.test(pw)) return 'รหัสผ่านต้องมีทั้งตัวอักษรและตัวเลข'
  return null
}

function randomIndexes(n, max) {
  const out = new Uint32Array(n)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(out)
  else for (let i = 0; i < n; i += 1) out[i] = Math.floor(Math.random() * 0xffffffff)
  return Array.from(out, (v) => v % max)
}
const pick = (alphabet, n) => randomIndexes(n, alphabet.length).map((i) => alphabet[i]).join('')

const NO_LOOKALIKE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // ไม่มี I O 0 1
const LOWER = 'abcdefghjkmnpqrstuvwxyz'

/** รหัสผ่านชั่วคราว 10 ตัว มีตัวอักษรและตัวเลขเสมอ */
export function generateTempPassword() {
  for (;;) {
    const pw = pick(NO_LOOKALIKE + LOWER, 10)
    if (!passwordProblem(pw)) return pw
  }
}

/** รหัสสำรองของแอดมิน รูปแบบ ABCD-EFGH ไม่ซ้ำกัน */
export function generateBackupCodes(n = POLICY.backupCodeCount) {
  const set = new Set()
  while (set.size < n) set.add(`${pick(NO_LOOKALIKE, 4)}-${pick(NO_LOOKALIKE, 4)}`)
  return [...set]
}

/** secret ของ Google Authenticator (base32 16 ตัว) */
export function generateTotpSecret() {
  return pick('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', 16)
}

export const newSalt = () => pick(NO_LOOKALIKE + LOWER, 16)
export const hashPassword = (password, salt) => sha256(`${salt}:${password}`)
export const hashBackupCode = (code) => sha256(`backup:${String(code).trim().toUpperCase()}`)

/** งานบุคลากรรีเซ็ตได้ทุกคนยกเว้นแอดมิน · แอดมินรีเซ็ตได้ทุกคน · ห้ามรีเซ็ตตัวเอง */
export function canResetAccount(actor, target) {
  if (!actor || !target || actor.id === target.id) return false
  const roles = actor.roles || []
  if (roles.includes('admin')) return true
  if (roles.includes('hr')) return !(target.roles || []).includes('admin')
  return false
}
