// แปลงชุดคะแนน { c1: {id: {level}}, c2: {level}, c3: {id: {level}} } เป็นคะแนนตามสูตร (ใช้ทั้งหน้าจอและชั้นข้อมูล)
import { componentScores } from './scoring'

const levelOf = (v) => (v && typeof v.level === 'number' ? v.level : null)

/** แยกระดับตามตัวชี้วัดที่ snapshot ไว้ใน PA (ค่าตั้งต้น D16) */
export function levelsFrom(pa, scores) {
  const standard = pa.indicators.filter((i) => i.part === 'standard')
  const challenge = pa.indicators.filter((i) => i.part === 'challenge')
  return {
    part1Levels: standard.map((i) => levelOf(scores?.c1?.[i.id])),
    part1Max: standard.map((i) => i.scale || 4),
    challengeLevels: challenge.map((i) => levelOf(scores?.c1?.[i.id])),
    challengeMax: challenge.map((i) => i.scale || 4),
    c2Level: levelOf(scores?.c2),
    c3Levels: Object.values(scores?.c3 || {}).map(levelOf),
  }
}

export function scoresOf(pa, scores) {
  return componentScores(levelsFrom(pa, scores))
}

/** จำนวนข้อที่ให้ระดับแล้ว */
export function ratedCount(pa, scores) {
  const l = levelsFrom(pa, scores)
  const n = (arr) => arr.filter((v) => v !== null).length
  return { c1: n(l.part1Levels) + n(l.challengeLevels), c1Total: l.part1Levels.length + l.challengeLevels.length, c2: l.c2Level !== null, c3: n(l.c3Levels), c3Total: l.c3Levels.length }
}

/** เติมข้อขององค์ 3 ที่ยังไม่มีในชุดคะแนนเป็นระดับว่าง เพื่อให้นับจำนวนข้อครบ 10 */
export function withAllC3(scores, c3Items) {
  const c3 = { ...(scores?.c3 || {}) }
  for (const item of c3Items) if (!c3[item.id]) c3[item.id] = { level: null, comment: '' }
  return { c1: { ...(scores?.c1 || {}) }, c2: { level: null, comment: '', ...(scores?.c2 || {}) }, c3 }
}
