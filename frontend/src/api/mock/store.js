import { createMockDb } from './db'
import { buildSeed } from '@/mocks/seed'

let db = null

/** ฐานข้อมูลจำลองตัวเดียวของแอป */
export function getMockDb() {
  if (!db) db = createMockDb({ seed: buildSeed })
  return db
}

function memoryStore() {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)) }, removeItem: (k) => { m.delete(k) } }
}

/** สำหรับเทสต์: สร้างใหม่จาก seed · ค่าเริ่มต้นเก็บในหน่วยความจำ (ส่ง null = ไม่มี storage เลย) */
export function resetMockDbForTests(storage = memoryStore()) {
  db = createMockDb({ seed: buildSeed, storage })
  return db
}
