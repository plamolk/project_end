// แปลงชุดคะแนน { c1, c2, c3 } (แต่ละองค์เป็นแผนที่ รหัสข้อ → { level }) เป็นคะแนนตามหมวด
// ใช้ทั้งหน้าจอและชั้นข้อมูล · สูตรหมวด = Σ(ระดับ ÷ ระดับเต็ม × น้ำหนัก) ÷ Σน้ำหนัก × คะแนนเต็ม
import { round2 } from './scoring'
import { maxLevelOf, scoredItemsOf, groupOfItem } from './groups'

const levelOf = (v) => (v && typeof v.level === 'number' ? v.level : null)
const keyOf = (group) => `c${group?.component || 1}`

/** คะแนนของข้อหนึ่งในชุดคะแนน (อ่านตามองค์ของหมวด) */
export function entryOf(scores, pa, item) {
  return scores?.[keyOf(groupOfItem(pa, item))]?.[item.id]
}

function groupScore(group, items, scores, pa) {
  const max = maxLevelOf(group.type)
  const totalWeight = items.reduce((acc, i) => acc + (Number(i.weight) || 0), 0)
  if (!totalWeight) return 0
  const got = items.reduce((acc, i) => {
    const level = levelOf(entryOf(scores, pa, i))
    return acc + (level === null ? 0 : (Math.min(level, max) / max) * (Number(i.weight) || 0))
  }, 0)
  return (got / totalWeight) * (Number(group.fullScore) || 0)
}

/** คะแนนรายหมวด รายองค์ และรวม · องค์ปัด 2 ตำแหน่ง รวม = ผลบวกองค์ที่ปัดแล้ว (D18) */
export function scoreSheet(pa, scores) {
  const items = scoredItemsOf(pa)
  const groups = (pa?.groups || []).map((g) => {
    const raw = groupScore(g, items.filter((i) => i.groupId === g.id), scores, pa)
    return { id: g.id, component: g.component, kind: g.kind, name: g.name, fullScore: Number(g.fullScore) || 0, raw, score: round2(raw) }
  })
  const sumRaw = (pick) => groups.filter(pick).reduce((acc, g) => acc + g.raw, 0)
  const full = (c) => groups.filter((g) => g.component === c).reduce((acc, g) => acc + g.fullScore, 0)
  const c1 = round2(sumRaw((g) => g.component === 1))
  const c2 = round2(sumRaw((g) => g.component === 2))
  const c3 = round2(sumRaw((g) => g.component === 3))
  return {
    groups: groups.map(({ raw, ...g }) => g),
    c1Part1: round2(sumRaw((g) => g.kind === 'standard')),
    c1Part2: round2(sumRaw((g) => g.kind === 'challenge')),
    c1, c2, c3,
    total: round2(c1 + c2 + c3),
    full: { c1: full(1), c2: full(2), c3: full(3) },
  }
}

export const scoresOf = scoreSheet

/** จำนวนข้อที่ให้ระดับแล้วรายองค์ */
export function ratedCount(pa, scores) {
  const out = { c1: 0, c1Total: 0, c2: 0, c2Total: 0, c3: 0, c3Total: 0 }
  for (const item of scoredItemsOf(pa)) {
    const key = keyOf(groupOfItem(pa, item))
    out[`${key}Total`] += 1
    if (levelOf(entryOf(scores, pa, item)) !== null) out[key] += 1
  }
  return out
}

/** เติมข้อที่ยังไม่มีในชุดคะแนนเป็นระดับว่าง (คงข้อมูลเดิมของข้อที่มีอยู่) */
export function withAllItems(pa, scores) {
  const out = { ...(scores || {}), c1: { ...(scores?.c1 || {}) }, c2: { ...(scores?.c2 || {}) }, c3: { ...(scores?.c3 || {}) } }
  for (const item of scoredItemsOf(pa)) {
    const key = keyOf(groupOfItem(pa, item))
    if (!out[key][item.id]) out[key][item.id] = { level: null }
  }
  return out
}
