import { test, expect } from 'vitest'
import { GROUP_TYPES, maxLevelOf, buildDefaultGroups, groupTotal, groupsProblem, scoredItemsOf, groupOfItem } from '@/domain/groups'
import { scoreSheet, ratedCount, withAllItems, entryOf } from '@/domain/score-sheet'

function makePa(standing = 'professional') {
  const groups = buildDefaultGroups(standing)
  const g = (kind) => `${standing}:g:${kind}`
  const indicators = [
    { id: `${standing}:workload:1.1`, part: 'workload', code: '1.1' },
    ...Array.from({ length: 15 }, (_, i) => ({ id: `s${i}`, part: 'standard', groupId: g('standard'), weight: 1 })),
    { id: 'ch-m', part: 'challenge', code: 'method', groupId: g('challenge'), weight: 20 },
    { id: 'ch-q', part: 'challenge', code: 'quantitative', groupId: g('challenge'), weight: 10 },
    { id: 'ch-l', part: 'challenge', code: 'qualitative', groupId: g('challenge'), weight: 10 },
    { id: 'as-1', part: 'assigned', groupId: g('assigned'), weight: 1 },
    ...Array.from({ length: 10 }, (_, i) => ({ id: `co${i + 1}`, part: 'conduct', groupId: g('conduct'), weight: 1 })),
  ]
  return { standing, groups, indicators }
}
const lv = (level) => ({ level })
function scores(pa, { std = 3, ch = [4, 2, 2], as = 4, co = 3 } = {}) {
  const c1 = {}
  pa.indicators.filter((i) => i.part === 'standard').forEach((i) => { c1[i.id] = lv(std) })
  ;['ch-m', 'ch-q', 'ch-l'].forEach((id, k) => { c1[id] = lv(ch[k]) })
  const c3 = Object.fromEntries(pa.indicators.filter((i) => i.part === 'conduct').map((i) => [i.id, lv(co)]))
  return { c1, c2: { 'as-1': lv(as) }, c3 }
}

test('group types and their maximum level', () => {
  expect(GROUP_TYPES).toEqual(['scale4', 'scale5', 'yes_no'])
  expect([maxLevelOf('scale4'), maxLevelOf('scale5'), maxLevelOf('yes_no')]).toEqual([4, 5, 1])
})

test('default groups follow the template and total 100', () => {
  const groups = buildDefaultGroups('none')
  expect(groups.map((g) => [g.id, g.component, g.kind, g.type, g.fullScore])).toEqual([
    ['none:g:standard', 1, 'standard', 'scale4', 60],
    ['none:g:challenge', 1, 'challenge', 'scale4', 20],
    ['none:g:assigned', 2, 'assigned', 'scale5', 10],
    ['none:g:conduct', 3, 'conduct', 'scale4', 10],
  ])
  expect(groups.map((g) => g.name)).toEqual(['ผลการปฏิบัติงานตามมาตรฐานตำแหน่ง', 'ประเด็นท้าทาย', 'การมีส่วนร่วมในการพัฒนาการศึกษา', 'วินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ'])
  expect(groupTotal(groups)).toBe(100)
  expect(groupsProblem(groups)).toBeNull()
})

test('groupsProblem: total must be 100, names required, known types only', () => {
  const g = buildDefaultGroups('none')
  expect(groupsProblem(g.map((x, i) => (i === 0 ? { ...x, fullScore: 59 } : x)))).toBe('ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก')
  expect(groupsProblem(g.map((x, i) => (i === 0 ? { ...x, fullScore: 61 } : x)))).toBe('ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก')
  expect(groupsProblem(g.map((x, i) => (i === 1 ? { ...x, name: '  ' } : x)))).toBe('ตั้งชื่อหมวดให้ครบทุกหมวด')
  expect(groupsProblem(g.map((x, i) => (i === 1 ? { ...x, type: 'scale3' } : x)))).toBe('ชนิดของหมวดไม่ถูกต้อง')
  expect(groupsProblem(g.map((x, i) => (i === 1 ? { ...x, fullScore: -5 } : i === 0 ? { ...x, fullScore: 70 } : x)))).toBe('คะแนนเต็มต้องไม่ติดลบ')
  expect(groupsProblem(g.map((x, i) => (i === 0 ? { ...x, fullScore: 59.995 } : x)))).toBeNull()
})

test('scored items exclude workload and know their group', () => {
  const pa = makePa()
  expect(scoredItemsOf(pa)).toHaveLength(29)
  expect(groupOfItem(pa, pa.indicators.find((i) => i.id === 'as-1')).kind).toBe('assigned')
  expect(entryOf({ c2: { 'as-1': { level: 5 } } }, pa, pa.indicators.find((i) => i.id === 'as-1'))).toEqual({ level: 5 })
})

test('all top levels give 100', () => {
  const pa = makePa()
  const s = scoreSheet(pa, scores(pa, { std: 4, ch: [4, 4, 4], as: 5, co: 4 }))
  expect([s.c1Part1, s.c1Part2, s.c1, s.c2, s.c3, s.total]).toEqual([60, 20, 80, 10, 10, 100])
  expect(s.full).toEqual({ c1: 80, c2: 10, c3: 10 })
})

test('defaults reproduce the template formulas', () => {
  const pa = makePa()
  const s = scoreSheet(pa, scores(pa))
  expect(s.c1Part1).toBe(45) // 15 × 3
  expect(s.c1Part2).toBe(15) // (4×5 + 2×2.5 + 2×2.5) ÷ 2
  expect(s.c2).toBe(8) // 4 × 2
  expect(s.c3).toBe(7.5) // 30 ÷ 4
  expect(s.total).toBe(75.5)
  expect(scoreSheet(pa, scores(pa, { ch: [4, 3, 3] })).c1Part2).toBe(17.5)
  expect(s.groups.map((g) => [g.kind, g.score])).toEqual([['standard', 45], ['challenge', 15], ['assigned', 8], ['conduct', 7.5]])
})

test('unrated items count as 0', () => {
  const pa = makePa()
  const s = scoreSheet(pa, { c1: {}, c2: {}, c3: {} })
  expect(s.total).toBe(0)
  expect(scoreSheet(pa, undefined).total).toBe(0)
})

test('yes/no group: มี = full share, ไม่มี = 0', () => {
  const pa = makePa()
  pa.groups = pa.groups.map((g) => (g.kind === 'challenge' ? { ...g, type: 'yes_no' } : g))
  expect(scoreSheet(pa, scores(pa, { ch: [1, 0, 1] })).c1Part2).toBe(15) // (20 + 0 + 10) ÷ 40 × 20
})

test('HR full scores and weights change the result', () => {
  const pa = makePa()
  pa.groups = pa.groups.map((g) => (g.kind === 'standard' ? { ...g, fullScore: 50 } : g.kind === 'challenge' ? { ...g, fullScore: 30 } : g))
  const s = scoreSheet(pa, scores(pa, { std: 4, ch: [4, 0, 0] }))
  expect(s.c1Part1).toBe(50)
  expect(s.c1Part2).toBe(15) // only method (weight 20 of 40) at full
  expect(s.full.c1).toBe(80)
})

test('ratedCount and withAllItems', () => {
  const pa = makePa()
  const partial = { c1: { s0: lv(3), 'ch-m': lv(2) }, c2: {}, c3: { co1: lv(4) } }
  expect(ratedCount(pa, partial)).toEqual({ c1: 2, c1Total: 18, c2: 0, c2Total: 1, c3: 1, c3Total: 10 })
  const full = withAllItems(pa, partial)
  expect(Object.keys(full.c1)).toHaveLength(18)
  expect(full.c2['as-1']).toEqual({ level: null })
  expect(full.c3.co1).toEqual({ level: 4 })
  expect(Object.keys(full.c3)).toHaveLength(10)
})
