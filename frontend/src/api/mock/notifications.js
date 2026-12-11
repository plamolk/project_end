// api โหมดข้อมูลสมมติ · การแจ้งเตือนในระบบ
import { withLatency } from './latency'
import { getMockDb } from './store'

export const list = withLatency((userId) =>
  getMockDb().find('notifications', (n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)

export const markRead = withLatency((id) => getMockDb().update('notifications', id, { read: true }))

export const markAllRead = withLatency((userId) => {
  const db = getMockDb()
  for (const n of db.find('notifications', (x) => x.userId === userId && !x.read)) db.update('notifications', n.id, { read: true })
  return true
})

/** ใช้ภายในชั้น mock: สร้างการแจ้งเตือนให้ผู้ใช้ */
export function pushNotification(userId, text, to) {
  const db = getMockDb()
  db.insert('notifications', { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, userId, text, to, createdAt: new Date().toISOString(), read: false })
}
