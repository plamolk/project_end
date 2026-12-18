// สูตรพื้นฐานของคะแนนเลื่อนขั้น (ว 23/2564) · สูตรหมวดอยู่ที่ score-sheet.js
// โค้ดล้วน ไม่ผูกกับ Vue เพื่อให้ backend ใช้ตรวจทานสูตรเดียวกันได้

/** ปัดทศนิยม 2 ตำแหน่งแบบปัดครึ่งขึ้นตามฐานสิบ (89.995 → 90) */
export function round2(x) {
  if (x === null || x === undefined || Number.isNaN(x)) return 0
  return Number(Math.round(Number(`${x}e2`)) + 'e-2')
}

const sum = (list) => list.reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0)

/** (ผลรวมระดับที่ได้ ÷ ผลรวมระดับเต็ม) × full · ไม่ปัด · null นับเป็น 0 */
export function scoreByShare(levels, maxLevels, full) {
  const maxTotal = sum(maxLevels)
  if (!maxTotal) return 0
  return (sum(levels) / maxTotal) * full
}

/** ค่าเฉลี่ยรายองค์ของผู้ประเมิน · ปัดรายองค์แล้วรวม */
export function averageScores(list) {
  if (!list || list.length === 0) return null
  const avg = (key) => round2(sum(list.map((s) => s[key])) / list.length)
  const c1 = avg('c1')
  const c2 = avg('c2')
  const c3 = avg('c3')
  return { c1Part1: avg('c1Part1'), c1Part2: avg('c1Part2'), c1, c2, c3, total: round2(c1 + c2 + c3), full: list[0].full }
}
