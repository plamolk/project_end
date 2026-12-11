// api โหมดข้อมูลสมมติ · เข้าสู่ระบบ
import { withLatency } from './latency'
import { getMockDb } from './store'
import { POLICY } from '@/config/policy'

export const listDemoAccounts = withLatency(() =>
  getMockDb().all('demoAccounts').map((a) => ({ key: a.id, label: a.label, description: a.description, email: a.email })),
)

/** เข้าด้วยบัญชีตัวอย่าง (แทนการกด Google/SSO ในโหมดข้อมูลสมมติ) */
export const loginDemo = withLatency((key) => {
  const db = getMockDb()
  const account = db.get('demoAccounts', key)
  if (!account || !account.userId) return { user: null, notFound: true, email: account?.email || '' }
  const user = db.get('users', account.userId)
  if (!user || user.status === 'disabled') return { user: null, notFound: true, email: account.email }
  if (user.status === 'never_logged_in') db.update('users', user.id, { status: 'active' })
  return { user: db.get('users', user.id), notFound: false }
})

export const verifyTwoFactor = withLatency((code) => String(code).trim() === POLICY.mockTwoFactorCode)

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
    out.evaluator = db.all('assignments').filter((a) => a.evaluatorId === userId && visible.has(a.evaluationId) && a.status !== 'confirmed').length
  }
  return out
})

/** เบราว์เซอร์ยังเก็บข้อมูลได้ไหม (พื้นที่เต็ม หรือโหมดที่เก็บไม่ได้ → false) */
export const isStoragePersistent = () => getMockDb().persistent

/** แจ้งเมื่อข้อมูลเปลี่ยน · คืนฟังก์ชันยกเลิก */
export const onDataChange = (fn) => getMockDb().onChange(fn)
