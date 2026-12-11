// api โหมดข้อมูลสมมติ · โปรไฟล์ของผู้ใช้ที่เข้าสู่ระบบ
import { withLatency } from './latency'
import { getMockDb } from './store'
import { ApiError } from '../errors'

const EDITABLE = ['name', 'phone', 'avatarUrl', 'signatureUrl']

export const getProfile = withLatency((userId) => {
  const db = getMockDb()
  const user = db.get('users', userId)
  if (!user) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ใช้')
  const dept = user.departmentId ? db.get('departments', user.departmentId) : null
  return { ...user, departmentName: dept?.name || '' }
})

export const updateProfile = withLatency((userId, patch) => {
  const db = getMockDb()
  const clean = Object.fromEntries(Object.entries(patch || {}).filter(([k]) => EDITABLE.includes(k)))
  if ('name' in clean && !String(clean.name).trim()) throw new ApiError('VALIDATION', 'กรอกชื่อ-สกุล')
  if ('phone' in clean && clean.phone && !/^[0-9+\-\s]{9,15}$/.test(clean.phone)) throw new ApiError('VALIDATION', 'เบอร์โทรไม่ถูกต้อง')
  const user = db.update('users', userId, clean)
  if (!user) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ใช้')
  return user
})
