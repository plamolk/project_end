import { test, expect } from 'vitest'
import { buildSeed, DEMO_ACCOUNTS } from '@/mocks/seed'
import { paProgress, isPaComplete } from '@/domain/pa-progress'
import { averageScores } from '@/domain/scoring'
import { scoreSheet } from '@/domain/score-sheet'
import { gradeOf, GRADES } from '@/domain/grade'
import { PENDING_TEXT } from '@/mocks/seed/indicator-texts'
import { EXPECTED_LEVEL } from '@/constants/expected-level'
import { ROLE_ORDER, isCommitteeComplete } from '@/domain/committee'

const s = buildSeed()
const userOf = (key) => s.users.find((u) => u.id === DEMO_ACCOUNTS[key])
const paOf = (key, fy = 2570) => s.paAgreements.find((p) => p.userId === DEMO_ACCOUNTS[key] && p.fiscalYear === fy)

function finalOf(userId, roundId) {
  const ev = s.salaryEvaluations.find((e) => e.userId === userId && e.roundId === roundId)
  const pa = s.paAgreements.find((p) => p.id === ev.paId)
  const list = s.assignments.filter((a) => a.evaluationId === ev.id && a.status === 'confirmed').map((a) => scoreSheet(pa, a.scores))
  return averageScores(list)
}

const STANDINGS = ['none', 'professional', 'senior_professional', 'expert', 'senior_expert']

test('33 items (4 workload + 29 scored) and 4 groups for each of the 5 standings', () => {
  for (const st of STANDINGS) {
    const items = s.indicators.filter((i) => i.standing === st)
    expect(items).toHaveLength(33)
    expect(items.filter((i) => i.groupId)).toHaveLength(29)
    expect(s.indicatorGroups.filter((g) => g.standing === st).map((g) => [g.kind, g.fullScore])).toEqual([['standard', 60], ['challenge', 20], ['assigned', 10], ['conduct', 10]])
  }
  expect(s.indicators.filter((i) => i.standing === 'none' && i.part === 'challenge').map((i) => i.weight)).toEqual([20, 10, 10])
  expect(s).not.toHaveProperty('c3Items')
})

test('every PA snapshots its groups', () => {
  s.paAgreements.forEach((pa) => expect(pa.groups.map((g) => g.kind)).toEqual(['standard', 'challenge', 'assigned', 'conduct']))
})

test('standard descriptions are the official texts (no placeholder)', () => {
  const std = s.indicators.filter((i) => i.part === 'standard')
  expect(std).toHaveLength(75)
  std.forEach((i) => expect(i.description).not.toBe(PENDING_TEXT))
  expect(s.indicators.find((i) => i.id === 'professional:standard:1.1').description).toBe('มีการจัดทำรายวิชาและหน่วยการเรียนรู้ให้สอดคล้องกับมาตรฐานการเรียนรู้ และตัวชี้วัดหรือผลการเรียนรู้ ตามหลักสูตร เพื่อให้ผู้เรียนได้พัฒนาสมรรถนะและการเรียนรู้เต็มตามศักยภาพ โดยมีการพัฒนารายวิชาและหน่วยการเรียนรู้ ให้สอดคล้องกับบริบทของสถานศึกษา ผู้เรียน และท้องถิ่น และสามารถแก้ไขปัญหาในการจัดการเรียนรู้ได้')
  expect(s.indicators.find((i) => i.id === 'senior_expert:standard:3.3').description.endsWith('เป็นผู้นำและสร้างการเปลี่ยนแปลงในวงวิชาชีพ')).toBe(true)
})

test('expected-level paragraphs for 5 standings', () => {
  expect(Object.keys(EXPECTED_LEVEL).sort()).toEqual([...STANDINGS].sort())
  expect(EXPECTED_LEVEL.senior_expert).toContain('การสร้างการเปลี่ยนแปลง')
  expect(EXPECTED_LEVEL.professional).toContain('การแก้ไขปัญหา การจัดการเรียนรู้และพัฒนาคุณภาพการเรียนรู้ของผู้เรียน')
})

test('indicator titles match README', () => {
  expect(s.indicators.find((i) => i.id === 'professional:standard:1.4').title).toBe('สร้างและหรือพัฒนาสื่อ นวัตกรรม เทคโนโลยีและแหล่งเรียนรู้')
  expect(s.indicators.find((i) => i.id === 'none:workload:1.3').title).toBe('งานพัฒนาคุณภาพการจัดการศึกษาของสถานศึกษา')
  expect(s.indicators.find((i) => i.id === 'none:standard:3.3').title).toBe('นำความรู้ ความสามารถ ทักษะที่ได้จากการพัฒนาตนเองและวิชาชีพมาใช้')
})

test('every standard description is non-empty', () => {
  s.indicators.filter((i) => i.part === 'standard').forEach((i) => expect(i.description.trim()).not.toBe(''))
})

test('component 3 has the 10 official items in every standing', () => {
  const c3 = (st) => s.indicators.filter((i) => i.standing === st && i.part === 'conduct').sort((a, b) => a.order - b.order).map((i) => ({ text: i.title }))
  STANDINGS.forEach((st) => expect(c3(st)).toHaveLength(10))
  const items = c3('expert')
  expect(items[0].text).toBe('ยึดมั่นในสถาบันหลักของประเทศ อันได้แก่ ชาติ ศาสนา พระมหากษัตริย์ และการปกครองระบอบประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข')
  expect(items[5].text).toBe('ปฏิบัติหน้าที่อย่างเป็นธรรมและไม่เลือกปฏิบัติ')
  expect(items[9].text).toBe('มีวินัยและการรักษาวินัย')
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

test('teacher-a 2569-2 final 85.71 very good, 2569-1 81.75 (challenge weighted 20/10/10)', () => {
  const a = finalOf(DEMO_ACCOUNTS['teacher-a'], '2569-2')
  expect(a.total).toBe(85.71)
  expect(gradeOf(a.total).key).toBe('very_good')
  expect(finalOf(DEMO_ACCOUNTS['teacher-a'], '2569-1').total).toBe(81.75)
})

test('teacher-a 2569-2 self total 92', () => {
  const ev = s.salaryEvaluations.find((e) => e.userId === DEMO_ACCOUNTS['teacher-a'] && e.roundId === '2569-2')
  const pa = s.paAgreements.find((p) => p.id === ev.paId)
  expect(scoreSheet(pa, ev.self).total).toBe(92)
})

test('deputy academic gave component 3 item 1 level 3 to teacher-a in 2569-2 (score-edit demo)', () => {
  const ev = s.salaryEvaluations.find((e) => e.userId === DEMO_ACCOUNTS['teacher-a'] && e.roundId === '2569-2')
  const dep = 'u-dep1'
  const a = s.assignments.find((x) => x.evaluationId === ev.id && x.evaluatorId === dep)
  const pa = s.paAgreements.find((p) => p.id === ev.paId)
  expect(a.scores.c3[`${pa.standing}:conduct:1`].level).toBe(3)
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
  expect(Object.keys(DEMO_ACCOUNTS)).toEqual(['teacher-a', 'teacher-b', 'teacher-c', 'teacher-e', 'first-login', 'director', 'external', 'hr', 'admin'])
  expect(DEMO_ACCOUNTS['first-login']).toBe('u-t12')
  expect(s.demoAccounts).toHaveLength(9)
})

test('share tokens exist', () => {
  expect(s.shares.map((x) => x.token).sort()).toEqual(['demo-evaluators', 'demo-expired', 'demo-public'])
})

test('every user has one credentials row; only u-t12 must change password', () => {
  expect(s.credentials.map((c) => c.id).sort()).toEqual(s.users.map((u) => u.id).sort())
  expect(s.credentials.filter((c) => c.mustChangePassword).map((c) => c.id)).toEqual(['u-t12'])
  expect(s.credentials.find((c) => c.id === 'u-t12').twoFactorEnabled).toBe(false)
  expect(new Set(s.credentials.map((c) => c.username)).size).toBe(s.credentials.length)
  s.users.forEach((u) => { expect(u).not.toHaveProperty('hash'); expect(u).not.toHaveProperty('passwordHash') })
})

const caseOf = (uid, roundId) => s.assignments.filter((a) => a.evaluationId === `se-${uid}-${roundId}`)

test('every assignment has a committee role and no capacity', () => {
  for (const a of s.assignments) {
    expect(ROLE_ORDER).toContain(a.role)
    expect('capacity' in a).toBe(false)
  }
})

test('closed-round committees keep 6 people with u-dir chair and u-dep1 secretary', () => {
  const list = caseOf('u-t01', '2569-2')
  expect(list).toHaveLength(6)
  expect(list.find((a) => a.role === 'chair').evaluatorId).toBe('u-dir')
  expect(list.find((a) => a.role === 'secretary').evaluatorId).toBe('u-dep1')
  expect(list.filter((a) => a.role === 'member')).toHaveLength(4)
})

test('open round: u-t09 and u-t12 have only a chair; everyone else has a full committee', () => {
  const open = s.salaryEvaluations.filter((e) => e.roundId === '2570-1')
  for (const ev of open) {
    const list = s.assignments.filter((a) => a.evaluationId === ev.id)
    if (['u-t09', 'u-t12'].includes(ev.userId)) {
      expect(list.map((a) => [a.evaluatorId, a.role])).toEqual([['u-dir', 'chair']])
    } else {
      expect(isCommitteeComplete(list)).toBe(true)
      expect(list.find((a) => a.role === 'chair').evaluatorId).toBe('u-dir')
    }
  }
})

test('committee defaults director is u-dir and there is no leadership collection', () => {
  expect(s.committeeDefaults).toEqual([{ id: 'default', directorId: 'u-dir' }])
  expect(s.leadership).toBeUndefined()
})
