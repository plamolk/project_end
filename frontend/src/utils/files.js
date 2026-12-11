// ตรวจและแปลงไฟล์หลักฐาน (README 6.2) · ฝั่งเซิร์ฟเวอร์ต้องตรวจซ้ำ
export const REJECT_MESSAGES = {
  type: 'ชนิดไฟล์ไม่รองรับ (รับ JPG, PNG, WEBP, PDF)',
  size: 'ไฟล์ใหญ่เกิน 50 MB',
  count: 'เลือกได้ครั้งละไม่เกิน 20 ไฟล์',
  total: 'แนบได้สูงสุดตามจำนวนที่กำหนดแล้ว',
}

export function validateFiles(files, { types, maxBytes, maxCount, existingCount = 0, limitTotal = null }) {
  const accepted = []
  const rejected = []
  const room = limitTotal === null ? Infinity : Math.max(0, limitTotal - existingCount)
  const capacity = Math.min(maxCount, room)
  for (const f of files) {
    if (!types.includes(f.type)) rejected.push({ name: f.name, reason: 'type' })
    else if (f.size > maxBytes) rejected.push({ name: f.name, reason: 'size' })
    else if (accepted.length >= capacity) rejected.push({ name: f.name, reason: 'count' })
    else accepted.push(f)
  }
  return { accepted, rejected }
}

const newId = () => `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function toEvidence(file) {
  const url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : ''
  return { id: newId(), kind: 'file', name: file.name, url, mime: file.type, size: file.size, caption: '', addedAt: new Date().toISOString() }
}

export function linkEvidence(url, name = '') {
  return { id: newId(), kind: 'link', name: name || url, url, mime: 'text/uri-list', size: 0, caption: '', addedAt: new Date().toISOString() }
}

export function formatBytes(n) {
  if (!n) return ''
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}
