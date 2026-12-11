// ตัวช่วยสร้างข้อมูลสมมติแบบคงที่ (ไม่สุ่ม เพื่อให้เทสต์และหน้าจอเหมือนกันทุกครั้ง)

/** กระจายผลรวมเป็นระดับ count ข้อแบบเฉลี่ย (ข้อที่ได้เพิ่ม 1 อยู่ท้าย) จำกัดในช่วง 1..max */
export function levelsFromSum(total, count, max = 4) {
  const clamped = Math.max(count, Math.min(total, count * max))
  const base = Math.floor(clamped / count)
  const extra = clamped - base * count
  return Array.from({ length: count }, (_, i) => (i >= count - extra ? base + 1 : base))
}

let seq = 0
export function resetIds() { seq = 0 }
export function nextId(prefix) {
  seq += 1
  return `${prefix}-${String(seq).padStart(4, '0')}`
}

/** หลักฐานตัวอย่าง: ไม่มีไฟล์จริง หน้าจอแสดงเป็นกรอบเทาพร้อมไอคอนและชื่อ */
export function ev(name, addedAt, { mime = 'image/jpeg', caption = '', kind = 'file', url = '' } = {}) {
  return { id: nextId('ev'), kind, name, url, mime, size: kind === 'link' ? 0 : 245760, caption, addedAt }
}
