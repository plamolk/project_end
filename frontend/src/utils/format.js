const TZ = 'Asia/Bangkok'

const dateShort = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })
const dateLong = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })
const time = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ })

function toDate(value) {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** "31 มี.ค. 2570" หรือ "31 มีนาคม 2570" */
export function formatThaiDate(value, style = 'short') {
  const d = toDate(value)
  if (!d) return '—'
  return (style === 'long' ? dateLong : dateShort).format(d)
}

/** "10:42 น." */
export function formatThaiTime(value) {
  const d = toDate(value)
  if (!d) return '—'
  return `${time.format(d)} น.`
}

export function formatThaiDateTime(value) {
  const d = toDate(value)
  if (!d) return '—'
  return `${formatThaiDate(d)} ${formatThaiTime(d)}`
}

/** คะแนนทศนิยม 2 ตำแหน่งเสมอ */
export function formatScore(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return Number(n).toFixed(2)
}

const bangkokDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' })

/** จำนวนวันตามปฏิทินไทยจากวันนี้ถึงวันปิดรับ (0 = วันสุดท้าย, ติดลบ = เลยกำหนด) */
export function daysLeft(deadline, now = new Date()) {
  const [y, m, d] = bangkokDate.format(now).split('-').map(Number)
  const [dy, dm, dd] = String(deadline).slice(0, 10).split('-').map(Number)
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(y, m - 1, d)) / 86400000)
}
