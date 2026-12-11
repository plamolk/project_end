import { test, expect } from 'vitest'
import { buildSeed, DEMO_ACCOUNTS } from '@/mocks/seed'
import { paProgress, isPaComplete } from '@/domain/pa-progress'
import { componentScores, averageScores } from '@/domain/scoring'
import { gradeOf, GRADES } from '@/domain/grade'
import { PENDING_TEXT } from '@/mocks/seed/indicator-texts'

const s = buildSeed()
const userOf = (key) => s.users.find((u) => u.id === DEMO_ACCOUNTS[key])
const paOf = (key, fy = 2570) => s.paAgreements.find((p) => p.userId === DEMO_ACCOUNTS[key] && p.fiscalYear === fy)

function scoresOf(assignment, pa, c3Items) {
  const std = pa.indicators.filter((i) => i.part === 'standard')
  const ch = pa.indicators.filter((i) => i.part === 'challenge')
  return componentScores({
    part1Levels: std.map((i) => assignment.scores.c1[i.id]?.level ?? null), part1Max: std.map((i) => i.scale),
    challengeLevels: ch.map((i) => assignment.scores.c1[i.id]?.level ?? null), challengeMax: ch.map((i) => i.scale),
    c2Level: assignment.scores.c2.level, c3Levels: c3Items.map((c) => assignment.scores.c3[c.id]?.level ?? null),
  })
}
function finalOf(userId, roundId) {
  const ev = s.salaryEvaluations.find((e) => e.userId === userId && e.roundId === roundId)
  const pa = s.paAgreements.find((p) => p.id === ev.paId)
  const list = s.assignments.filter((a) => a.evaluationId === ev.id && a.status === 'confirmed').map((a) => scoresOf(a, pa, s.c3Items))
  return averageScores(list)
}

test('22 items per seeded standing', () => {
  for (const st of ['none', 'professional']) expect(s.indicators.filter((i) => i.standing === st)).toHaveLength(22)
  expect(s.indicators.filter((i) => i.standing === 'senior_professional')).toHaveLength(0)
})

test('indicator titles match README', () => {
  expect(s.indicators.find((i) => i.id === 'professional:standard:1.4').title).toBe('สร้างและหรือพัฒนาสื่อ นวัตกรรม เทคโนโลยีและแหล่งเรียนรู้')
  expect(s.indicators.find((i) => i.id === 'none:workload:1.3').title).toBe('งานพัฒนาคุณภาพการจัดการศึกษาของสถานศึกษา')
  expect(s.indicators.find((i) => i.id === 'none:standard:3.3').title).toBe('นำความรู้ ความสามารถ ทักษะที่ได้จากการพัฒนาตนเองและวิชาชีพมาใช้')
})

test('every standard description is non-empty', () => {
  s.indicators.filter((i) => i.part === 'standard').forEach((i) => expect(i.description.trim()).not.toBe(''))
})

test('c3 placeholders', () => {
  expect(s.c3Items).toHaveLength(10)
  expect(s.c3Items.filter((i) => i.isPlaceholder)).toHaveLength(9)
  expect(s.c3Items[0].text).toBe('ยึดมั่นในสถาบันหลักของประเทศ อันได้แก่ ชาติ ศาสนา พระมหากษัตริย์ และการปกครองระบอบประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข')
  expect(s.c3Items[1].text).toBe(PENDING_TEXT)
})

test('teacher-a progress 12/22 with workload 1.4 empty', () => {
  const p = paProgress(paOf('teacher-a'))
  expect(p.done).toBe(12)
  expect(p.items.find((i) => i.key === 'workload-1.4').status).toBe('empty')
})

test('teacher-b submitted complete PA and draft self-assessment', () => {
  expect(paOf('teacher-b').status).toBe('submitted')
  expect(isPaComplete(paOf('teacher-b'))).toBe(true)
  expect(s.salaryEvaluations.find((e) => e.userId === DEMO_ACCOUNTS['teacher-b'] && e.roundId === '2570-1').status).toBe('draft')
})

test('teacher-c is locked in the open round', () => {
  expect(s.salaryEvaluations.find((e) => e.userId === DEMO_ACCOUNTS['teacher-c'] && e.roundId === '2570-1').status).toBe('locked')
})

test('teacher-a 2569-2 final 86.40 very good, 2569-1 82.10', () => {
  const a = finalOf(DEMO_ACCOUNTS['teacher-a'], '2569-2')
  expect(a.total).toBe(86.4)
  expect(gradeOf(a.total).key).toBe('very_good')
  expect(finalOf(DEMO_ACCOUNTS['teacher-a'], '2569-1').total).toBe(82.1)
})

test('teacher-a 2569-2 self total 92', () => {
  const ev = s.salaryEvaluations.find((e) => e.userId === DEMO_ACCOUNTS['teacher-a'] && e.roundId === '2569-2')
  const pa = s.paAgreements.find((p) => p.id === ev.paId)
  const std = pa.indicators.filter((i) => i.part === 'standard')
  const ch = pa.indicators.filter((i) => i.part === 'challenge')
  const self = componentScores({
    part1Levels: std.map((i) => ev.self.c1[i.id].level), part1Max: std.map(() => 4),
    challengeLevels: ch.map((i) => ev.self.c1[i.id].level), challengeMax: ch.map(() => 4),
    c2Level: ev.self.c2.level, c3Levels: s.c3Items.map((c) => ev.self.c3[c.id].level),
  })
  expect(self.total).toBe(92)
})

test('deputy academic gave c3-1 level 3 to teacher-a in 2569-2 (score-edit demo)', () => {
  const ev = s.salaryEvaluations.find((e) => e.userId === DEMO_ACCOUNTS['teacher-a'] && e.roundId === '2569-2')
  const dep = s.leadership.find((l) => l.position === 'deputy_academic').userId
  const a = s.assignments.find((x) => x.evaluationId === ev.id && x.evaluatorId === dep)
  expect(a.scores.c3['c3-1'].level).toBe(3)
})

test('all five grades appear in 2569-2', () => {
  const ids = [...new Set(s.salaryEvaluations.filter((e) => e.roundId === '2569-2').map((e) => e.userId))]
  const keys = new Set(ids.map((id) => gradeOf(finalOf(id, '2569-2').total).key))
  expect([...keys].sort()).toEqual(GRADES.map((g) => g.key).sort())
})

test('14 teachers in the open round', () => {
  const round = s.rounds.find((r) => r.id === '2570-1')
  expect(round.status).toBe('open')
  const teachers = s.users.filter((u) => u.roles.includes('teacher') && u.status !== 'disabled' && round.standings.includes(u.standing))
  expect(teachers).toHaveLength(14)
})

test('external evaluator assigned to exactly 2 teachers', () => {
  const ext = userOf('external')
  expect(ext.type).toBe('external')
  expect(s.assignments.filter((a) => a.evaluatorId === ext.id)).toHaveLength(2)
})

test('teacher-e is head of a department with teacher+evaluator roles', () => {
  const e = userOf('teacher-e')
  expect(e.roles).toEqual(expect.arrayContaining(['teacher', 'evaluator']))
  expect(s.departments.some((d) => d.headUserId === e.id)).toBe(true)
})

test('no one evaluates themselves', () => {
  for (const a of s.assignments) {
    const ev = s.salaryEvaluations.find((e) => e.id === a.evaluationId)
    expect(a.evaluatorId).not.toBe(ev.userId)
  }
})

test('no real-looking emails', () => s.users.forEach((u) => expect(u.email).toMatch(/@example\.ac\.th$|^$/)))

test('demo accounts cover the 9 cases', () => {
  expect(Object.keys(DEMO_ACCOUNTS)).toEqual(['teacher-a', 'teacher-b', 'teacher-c', 'teacher-e', 'director', 'external', 'hr', 'admin', 'not-found'])
  expect(DEMO_ACCOUNTS['not-found']).toBeNull()
  expect(s.demoAccounts).toHaveLength(9)
})

test('share tokens exist', () => {
  expect(s.shares.map((x) => x.token).sort()).toEqual(['demo-evaluators', 'demo-expired', 'demo-public'])
})
