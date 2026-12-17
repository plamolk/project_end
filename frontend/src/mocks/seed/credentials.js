// ข้อมูลเข้าระบบของผู้ใช้สมมติ (แยกจาก users เพื่อไม่ให้ hash / secret หลุดไปหน้าจอ)
// ทุกบัญชีใช้ DEMO_PASSWORD · u-t12 เข้าครั้งแรก (ต้องตั้งรหัสใหม่และ 2FA) · แอดมินมีรหัสสำรอง
import { hashPassword, hashBackupCode } from '@/domain/password'
import { DEMO_PASSWORD, DEMO_BACKUP_CODES } from './users'

const DEMO_SECRET = 'JBSWY3DPEHPK3PXP'
const FIRST_LOGIN = 'u-t12'

/** ชื่อผู้ใช้ = ส่วนหน้า @ ของอีเมล (ตัวพิมพ์เล็ก) */
export const usernameFromEmail = (email) => String(email || '').split('@')[0].trim().toLowerCase()

export function buildCredentials(users) {
  return users.map((u) => {
    const salt = `seed-${u.id}`
    const first = u.id === FIRST_LOGIN
    const admin = u.roles.includes('admin')
    return {
      id: u.id,
      username: usernameFromEmail(u.email),
      salt,
      hash: hashPassword(DEMO_PASSWORD, salt),
      mustChangePassword: first,
      twoFactorEnabled: !first,
      secret: first ? null : DEMO_SECRET,
      pendingSecret: null,
      backupCodeHashes: admin ? DEMO_BACKUP_CODES.map(hashBackupCode) : [],
      failedCount: 0,
      lockedUntil: null,
    }
  })
}
