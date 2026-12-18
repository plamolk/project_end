// หมวดคะแนน (README 6.3 · มติ 17 ธ.ค. · ออกแบบ 18 ธ.ค.)
// ทุกข้อที่ให้คะแนนอยู่ในหมวดเดียว · หมวดมีชนิด คะแนนเต็ม และอยู่ใต้องค์ 1, 2 หรือ 3

export const GROUP_TYPES = Object.freeze(['scale4', 'scale5', 'yes_no'])
export const GROUP_TYPE_LABELS = Object.freeze({ scale4: 'สเกล 1–4', scale5: 'สเกล 1–5', yes_no: 'มี / ไม่มี' })

/** ระดับเต็มของชนิดหมวด · มี/ไม่มี = 1 */
export function maxLevelOf(type) {
  return type === 'scale5' ? 5 : type === 'yes_no' ? 1 : 4
}

// ค่าตั้งต้นตามแม่แบบแบบประเมิน ว 23 (องค์ 1 = 60 + 20, องค์ 2 = 10, องค์ 3 = 10)
export const DEFAULT_GROUPS = Object.freeze([
  { kind: 'standard', component: 1, name: 'ผลการปฏิบัติงานตามมาตรฐานตำแหน่ง', type: 'scale4', fullScore: 60, order: 1 },
  { kind: 'challenge', component: 1, name: 'ประเด็นท้าทาย', type: 'scale4', fullScore: 20, order: 2 },
  { kind: 'assigned', component: 2, name: 'การมีส่วนร่วมในการพัฒนาการศึกษา', type: 'scale5', fullScore: 10, order: 3 },
  { kind: 'conduct', component: 3, name: 'วินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ', type: 'scale4', fullScore: 10, order: 4 },
])

export const groupIdOf = (standing, kind) => `${standing}:g:${kind}`

export function buildDefaultGroups(standing) {
  return DEFAULT_GROUPS.map((g) => ({ id: groupIdOf(standing, g.kind), standing, ...g }))
}

export const groupTotal = (groups) => (groups || []).reduce((acc, g) => acc + (Number(g.fullScore) || 0), 0)

/** @returns {string|null} ข้อความปัญหาของชุดหมวด หรือ null ถ้าบันทึกได้ */
export function groupsProblem(groups) {
  if (!groups?.length) return 'ต้องมีอย่างน้อย 1 หมวด'
  if (groups.some((g) => !String(g.name || '').trim())) return 'ตั้งชื่อหมวดให้ครบทุกหมวด'
  if (groups.some((g) => !GROUP_TYPES.includes(g.type))) return 'ชนิดของหมวดไม่ถูกต้อง'
  if (groups.some((g) => !Number.isFinite(Number(g.fullScore)) || Number(g.fullScore) < 0)) return 'คะแนนเต็มต้องไม่ติดลบ'
  if (Math.abs(groupTotal(groups) - 100) > 0.005) return 'ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก'
  return null
}

/** ข้อที่ให้คะแนน (มีหมวด) ตามลำดับใน PA */
export const scoredItemsOf = (pa) => (pa?.indicators || []).filter((i) => i.groupId)

export const groupOfItem = (pa, item) => (pa?.groups || []).find((g) => g.id === item?.groupId) || null

/** ข้อในหมวดชนิดหนึ่ง เช่น ข้อองค์ 3 (conduct) */
export function itemsOfKind(pa, kind) {
  const ids = new Set((pa?.groups || []).filter((g) => g.kind === kind).map((g) => g.id))
  return (pa?.indicators || []).filter((i) => ids.has(i.groupId))
}

/** ข้อองค์ 3 ในรูปแบบรายการเดิม { id, order, text } (สำหรับหน้าจอ) */
export function c3ItemsOf(pa) {
  return itemsOfKind(pa, 'conduct')
    .map((i, k) => ({ id: i.id, order: i.order ?? k + 1, text: i.title, isPlaceholder: false }))
    .sort((a, b) => a.order - b.order)
}

/** ข้อขององค์ 2 (งานที่ได้รับมอบหมาย) */
export const assignedItemOf = (pa) => itemsOfKind(pa, 'assigned')[0] || null

/** ระดับเต็มของข้อตามหมวดใน PA */
export function maxOfItem(pa, item) {
  return maxLevelOf((pa?.groups || []).find((g) => g.id === item?.groupId)?.type)
}

/** ป้ายระดับที่เลือก เช่น "ระดับ 3" หรือ "มี" / "ไม่มี" */
export function levelLabel(type, level) {
  if (typeof level !== 'number') return ''
  if (type === 'yes_no') return level ? 'มี' : 'ไม่มี'
  return `ระดับ ${level}`
}

/** ชนิดหมวดของข้อใน PA */
export const typeOfItem = (pa, item) => groupOfItem(pa, item)?.type || 'scale4'
