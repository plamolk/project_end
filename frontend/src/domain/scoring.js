// สูตรคะแนนเลื่อนขั้น (ว 23/2564) ตาม README 3.2 และเอกสารออกแบบ 8.3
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

/** องค์ 1: ตอนที่ 1 เต็ม 60 + ตอนที่ 2 (ประเด็นท้าทาย) เต็ม 20 (ค่าตั้งต้น D3) */
export function scoreC1(part1Levels, part1Max, challengeLevels, challengeMax) {
  const p1 = scoreByShare(part1Levels, part1Max, 60)
  const p2 = scoreByShare(challengeLevels, challengeMax, 20)
  return { c1Part1: round2(p1), c1Part2: round2(p2), c1: round2(p1 + p2) }
}

/** องค์ 2: ระดับ 1–5 × 2 เต็ม 10 */
export function scoreC2(level) {
  return typeof level === 'number' ? level * 2 : 0
}

/** องค์ 3: ผลรวม 10 ข้อ (1–4) ÷ 4 เต็ม 10 */
export function scoreC3(levels) {
  return round2(sum(levels) / 4)
}

/** คะแนนครบ 3 องค์ · รวม = ผลบวกขององค์ที่ปัดแล้ว (D18) */
export function componentScores({ part1Levels, part1Max, challengeLevels, challengeMax, c2Level, c3Levels }) {
  const c1 = scoreC1(part1Levels, part1Max, challengeLevels, challengeMax)
  const c2 = round2(scoreC2(c2Level))
  const c3 = scoreC3(c3Levels)
  return { ...c1, c2, c3, total: round2(c1.c1 + c2 + c3) }
}

/** ค่าเฉลี่ยรายองค์ของผู้ประเมิน · ปัดรายองค์แล้วรวม */
export function averageScores(list) {
  if (!list || list.length === 0) return null
  const avg = (key) => round2(sum(list.map((s) => s[key])) / list.length)
  const c1 = avg('c1')
  const c2 = avg('c2')
  const c3 = avg('c3')
  return { c1Part1: avg('c1Part1'), c1Part2: avg('c1Part2'), c1, c2, c3, total: round2(c1 + c2 + c3) }
}
