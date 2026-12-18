// ข้อมูลสมมติทั้งระบบ (เอกสารออกแบบ 8.4) · สร้างแบบคงที่ทุกครั้ง
import { DEPARTMENTS, COMMITTEE_DEFAULTS } from './org'
import { USERS, DEMO_ACCOUNTS, DEMO_ACCOUNT_LIST } from './users'
import { ROUNDS } from './rounds'
import { buildIndicatorSet } from './indicators'
import { buildDefaultGroups } from '@/domain/groups'
import { buildPa } from './pa'
import { BANDS, evaluatorScores, selfScores, closedCommitteeOf, openCommitteeOf, makeEvaluation, makeAssignment } from './salary'
import { resetIds } from './util'
import { STANDING_ORDER } from '@/constants/labels'
import { buildCredentials } from './credentials'

export { DEMO_ACCOUNTS }

const clone = (v) => JSON.parse(JSON.stringify(v))

// teacher-a รอบปิด: ชุดคะแนนรายกรรมการ ตามลำดับ closedCommitteeOf (ประธาน, เลขานุการ, กรรมการ 4 คน)
const TEACHER_A_2569_2 = [
  { s15: 55, s3: 11, c2: 4, s10: 30 },
  { s15: 50, s3: 11, c2: 4, s10: 32 },
  { s15: 52, s3: 11, c2: 4, s10: 31 },
  { s15: 55, s3: 11, c2: 4, s10: 34 },
  { s15: 51, s3: 11, c2: 4, s10: 33 },
  { s15: 53, s3: 9, c2: 4, s10: 31 },
] // เฉลี่ย 85.71 (ประเด็นท้าทายน้ำหนัก 20/10/10)
const TEACHER_A_2569_1 = [
  { s15: 49, s3: 10, c2: 4, s10: 30 },
  { s15: 48, s3: 9, c2: 4, s10: 29 },
  { s15: 51, s3: 10, c2: 4, s10: 30 },
  { s15: 51, s3: 10, c2: 4, s10: 32 },
  { s15: 51, s3: 10, c2: 4, s10: 29 },
  { s15: 51, s3: 10, c2: 4, s10: 31 },
] // เฉลี่ย 81.75
const TEACHER_A_SELF_2569_2 = { s15: 54, s3: 12, c2: 4, s10: 40 } // 92.00
const TEACHER_A_SELF_2569_1 = { s15: 52, s3: 11, c2: 4, s10: 36 } // 88.33

// ระดับผลของครูคนอื่นในรอบปิด (ให้ครบทั้ง 5 ระดับ)
const CLOSED_BANDS = {
  'u-t02': 'good', 'u-t03': 'excellent', 'u-t04': 'very_good', 'u-t05': 'very_good', 'u-t06': 'very_good',
  'u-t07': 'good', 'u-t08': 'excellent', 'u-t09': 'fair', 'u-t10': 'good', 'u-t11': 'fair',
  'u-t13': 'very_good', 'u-t14': 'excellent', 'u-t19': 'improve',
}

const CLOSED_COMMENTS = ['', 'ควรเพิ่มหลักฐานผลลัพธ์ผู้เรียนในข้อ 1.6', '', 'จัดกิจกรรมการเรียนรู้ได้ดี ควรต่อยอดเป็นนวัตกรรม', '', '']

export function buildSeed() {
  resetIds()
  const users = clone(USERS)
  const departments = clone(DEPARTMENTS)
  const committeeDefaults = clone(COMMITTEE_DEFAULTS)
  const rounds = clone(ROUNDS)
  const indicatorGroups = STANDING_ORDER.flatMap((st) => buildDefaultGroups(st))
  const indicators = STANDING_ORDER.flatMap((st) => buildIndicatorSet(st))
  const byId = Object.fromEntries(users.map((u) => [u.id, u]))

  const paAgreements = []
  const salaryEvaluations = []
  const assignments = []

  // ── รอบที่ปิดแล้ว (ปีงบ 2569) ─────────────────────────────
  const closedTeachers = ['u-t01', ...Object.keys(CLOSED_BANDS)]
  for (const uid of closedTeachers) {
    const user = byId[uid]
    const standing = user.standing
    const pa = buildPa({ userId: uid, fiscalYear: 2569, standing, status: 'submitted', submittedAt: '2025-11-15T03:00:00Z', date: '2025-12-01T03:00:00Z', actualResult: true, signed: true })
    paAgreements.push(pa)
    for (const roundId of ['2569-1', '2569-2']) {
      const r2 = roundId === '2569-2'
      const selfProfile = uid === 'u-t01' ? (r2 ? TEACHER_A_SELF_2569_2 : TEACHER_A_SELF_2569_1) : { ...BANDS[CLOSED_BANDS[uid]], s15: Math.min(60, BANDS[CLOSED_BANDS[uid]].s15 + 3) }
      const evaluation = makeEvaluation(user, roundId, pa, { status: 'completed', submittedAt: r2 ? '2026-09-15T03:00:00Z' : '2026-03-20T03:00:00Z', self: selfScores(pa, selfProfile) })
      salaryEvaluations.push(evaluation)
      closedCommitteeOf(user, departments).forEach((sup, idx) => {
        let profile = uid === 'u-t01' ? (r2 ? TEACHER_A_2569_2 : TEACHER_A_2569_1)[idx] : BANDS[CLOSED_BANDS[uid]]
        if (uid === 'u-t01' && r2 && sup.evaluatorId === 'u-dep1') {
          profile = { ...profile, c3: [3, 3, 3, 3, 3, 3, 3, 3, 4, 4] } // องค์ 3 ข้อ 1 = 3 ไว้สาธิตการแก้คะแนน
        }
        assignments.push(makeAssignment(evaluation, sup.evaluatorId, sup.role, {
          status: 'confirmed',
          scores: evaluatorScores(pa, profile, { comment: uid === 'u-t01' ? CLOSED_COMMENTS[idx] : '' }),
          summaryComment: uid === 'u-t01' ? CLOSED_COMMENTS[idx] : '',
          confirmedAt: r2 ? '2026-10-05T03:00:00Z' : '2026-04-10T03:00:00Z',
        }))
      })
    }
  }

  // ── รอบที่เปิดอยู่ (ปีงบ 2570 รอบ 1) ─────────────────────
  const D = '2026-11-20T03:00:00Z'
  const SUB = '2026-11-25T03:00:00Z'
  const open = rounds.find((r) => r.id === '2570-1')
  const inRound = users.filter((u) => u.roles.includes('teacher') && u.status !== 'disabled' && open.standings.includes(u.standing))
  const paOptions = {
    'u-t01': { workload: ['1.1', '1.2', '1.3'], standards: ['1.1', '1.2', '1.3', '2.1', '2.2', '3.1'], extraEntries: ['1.1', '3.1'], challenge: 'full' },
    'u-t05': { workload: ['1.1', '1.2', '1.3', '1.4'], standards: ['1.1'], challenge: 'none' },
    'u-t09': { workload: [], standards: [], challenge: 'none' },
    'u-t11': { workload: ['1.1', '1.2', '1.3', '1.4'], standards: ['1.1', '1.2', '1.3', '1.4'], challenge: 'none' },
    'u-t12': { workload: [], standards: [], challenge: 'none' },
    'u-t13': { workload: ['1.1', '1.2', '1.3', '1.4'], standards: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '2.1', '2.2', '2.3'], challenge: 'none' },
    'u-t14': { workload: ['1.1', '1.2', '1.3', '1.4'], standards: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '2.1', '2.2', '2.3', '2.4', '3.1'], challenge: 'full' },
  }
  // สถานะแบบเลื่อนขั้นในรอบเปิด
  const openState = {
    'u-t02': 'self_draft', 'u-t03': 'locked', 'u-t04': 'submitted', 'u-t06': 'submitted',
    'u-t07': 'locked', 'u-t08': 'completed', 'u-t10': 'self_empty',
  }

  for (const user of inRound) {
    const submittedPa = Boolean(openState[user.id])
    const pa = buildPa({
      userId: user.id, fiscalYear: 2570, standing: user.standing, date: D,
      status: submittedPa ? 'submitted' : 'draft', submittedAt: submittedPa ? '2026-11-10T03:00:00Z' : null,
      signed: submittedPa && user.id !== 'u-t02',
      ...(paOptions[user.id] || {}),
    })
    paAgreements.push(pa)

    const state = openState[user.id]
    const profile = BANDS[CLOSED_BANDS[user.id] || 'very_good']
    let self = selfScores(pa, profile, { limitC1: 0, c2: false, c3: false })
    let status = 'draft'
    let submittedAt = null
    if (state === 'self_draft') self = selfScores(pa, profile, { limitC1: 9, c2: true, c3: false })
    if (['submitted', 'locked', 'completed'].includes(state)) {
      self = selfScores(pa, { ...profile, s15: Math.min(60, profile.s15 + 2) })
      status = state
      submittedAt = SUB
    }
    const evaluation = makeEvaluation(user, '2570-1', pa, { status, submittedAt, self })
    salaryEvaluations.push(evaluation)

    // u-t09, u-t12: งานบุคลากรยังตั้งกรรมการไม่ครบ (ตัวอย่าง "กรรมการยังไม่ครบ")
    const committee = ['u-t09', 'u-t12'].includes(user.id) ? [{ evaluatorId: 'u-dir', role: 'chair' }] : openCommitteeOf(user, departments)
    committee.forEach((sup, idx) => {
      let aStatus = 'pending'
      let scores
      if (state === 'completed') aStatus = 'confirmed'
      if (state === 'locked' && user.id === 'u-t03') aStatus = idx < 2 ? 'confirmed' : idx === 2 ? 'draft' : 'pending'
      if (state === 'locked' && user.id === 'u-t07') aStatus = idx === 2 ? 'draft' : 'pending'
      if (aStatus === 'confirmed') scores = evaluatorScores(pa, profile)
      if (aStatus === 'draft') scores = evaluatorScores(pa, profile, { limitC1: 9 })
      assignments.push(makeAssignment(evaluation, sup.evaluatorId, sup.role, {
        status: aStatus, scores, confirmedAt: aStatus === 'confirmed' ? '2026-12-05T03:00:00Z' : null,
        summaryComment: aStatus === 'confirmed' ? 'ปฏิบัติงานได้ตามระดับที่คาดหวัง' : '',
      }))
    })
    if (user.id === 'u-t02' || user.id === 'u-t04') {
      assignments.push(makeAssignment(evaluation, 'u-ext', 'member', { status: 'pending' }))
    }
  }

  // จำนวนครูที่ใช้ชุดตัวชี้วัดแต่ละข้อ
  for (const ind of indicators) {
    ind.usedCount = paAgreements.filter((p) => p.standing === ind.standing && p.fiscalYear === 2570).length
  }

  const findAssignment = (userId, roundId, evaluatorId) => {
    const evaluation = salaryEvaluations.find((e) => e.userId === userId && e.roundId === roundId)
    return assignments.find((a) => a.evaluationId === evaluation.id && a.evaluatorId === evaluatorId)
  }
  const headOfUser = (userId) => departments.find((d) => d.id === byId[userId].departmentId)?.headUserId
  const ref = (userId, component, part, code) => `c${component}:${byId[userId].standing}:${part}:${code}`
  const scoreEditLogs = [
    { id: 'log-3', at: '2026-10-08T02:14:00Z', adminId: 'u-admin', evaluationId: 'se-u-t02-2569-2', assignmentId: findAssignment('u-t02', '2569-2', headOfUser('u-t02')).id, itemRef: ref('u-t02', 2, 'assigned', '1'), oldValue: 3, newValue: 4, reason: 'ผู้ประเมินเลือกระดับผิด แจ้งแก้เป็นลายลักษณ์อักษร' },
    { id: 'log-2', at: '2026-10-06T08:40:00Z', adminId: 'u-admin', evaluationId: 'se-u-t11-2569-2', assignmentId: findAssignment('u-t11', '2569-2', 'u-dir').id, itemRef: ref('u-t11', 1, 'standard', '2.3'), oldValue: 2, newValue: 3, reason: 'ตรวจหลักฐานเพิ่มเติมตามที่ผู้อำนวยการสั่ง' },
    { id: 'log-1', at: '2026-04-03T03:02:00Z', adminId: 'u-admin', evaluationId: 'se-u-t03-2569-1', assignmentId: findAssignment('u-t03', '2569-1', 'u-dep2').id, itemRef: ref('u-t03', 3, 'conduct', '1'), oldValue: 3, newValue: 4, reason: 'แก้ตามมติที่ประชุมคณะกรรมการ' },
  ]

  const notifications = [
    { id: 'n-1', userId: 'u-t01', text: 'PA1 ปีงบ 2570 ยังกรอกไม่ครบ เหลืออีก 10 รายการ', to: '/me/pa/2570', createdAt: '2026-12-08T02:00:00Z', read: false },
    { id: 'n-2', userId: 'u-t01', text: 'ผลประเมินปีงบ 2569 รอบ 2 ยืนยันครบแล้ว ดูบทสรุปได้', to: '/me/summary?round=2569-2', createdAt: '2026-10-05T04:00:00Z', read: true },
    { id: 'n-3', userId: 'u-t02', text: 'ส่ง PA1 แล้ว เริ่มประเมินตนเองในหน้าเลื่อนขั้นได้', to: '/me/salary/2570-1', createdAt: '2026-11-10T03:05:00Z', read: false },
    { id: 'n-4', userId: 'u-t05', text: 'มีครูรอให้คะแนน 2 คน', to: '/evaluate', createdAt: '2026-12-01T02:00:00Z', read: false },
    { id: 'n-5', userId: 'u-dir', text: 'ครูสมมติ ง. ส่งแบบประเมินเลื่อนขั้นแล้ว', to: '/evaluate', createdAt: '2026-11-25T03:10:00Z', read: false },
    { id: 'n-6', userId: 'u-hr', text: 'ครู 3 คนยังไม่เริ่มกรอก PA1 ปีงบ 2570', to: '/hr/rounds', createdAt: '2026-12-09T01:00:00Z', read: false },
    { id: 'n-7', userId: 'u-t03', text: 'ผู้ประเมินเริ่มให้คะแนนแล้ว แบบประเมินของคุณถูกล็อก', to: '/me/salary/2570-1', createdAt: '2026-12-02T03:00:00Z', read: false },
  ]

  const shares = [
    { token: 'demo-public', userId: 'u-t01', roundId: '2569-2', visibility: 'public', showEvidenceFiles: false, expiresAt: '2027-03-31', revoked: false },
    { token: 'demo-evaluators', userId: 'u-t03', roundId: '2569-2', visibility: 'evaluators', showEvidenceFiles: true, expiresAt: null, revoked: false },
    { token: 'demo-expired', userId: 'u-t01', roundId: '2569-1', visibility: 'public', showEvidenceFiles: false, expiresAt: '2026-10-31', revoked: false },
  ].map((x) => ({ id: x.token, ...x }))

  const auditLogs = [
    { id: 'au-3', at: '2026-12-04T03:12:00Z', actorId: 'u-admin', action: 'role.add', detail: 'เพิ่มบทบาท "ผู้ประเมิน" ให้ครูสมมติ จ.' },
    { id: 'au-2', at: '2026-10-01T02:00:00Z', actorId: 'u-hr', action: 'round.open', detail: 'เปิดรอบ ปีงบ 2570 รอบ 1' },
    { id: 'au-1', at: '2026-09-30T10:30:00Z', actorId: 'u-hr', action: 'round.close', detail: 'ปิดรอบ ปีงบ 2569 รอบ 2' },
  ]

  return {
    users,
    departments,
    committeeDefaults,
    rounds,
    indicatorGroups,
    indicators,
    paAgreements,
    salaryEvaluations,
    assignments,
    scoreEditLogs,
    notifications,
    shares,
    auditLogs,
    backups: [{ id: 'backup', lastAt: '2026-12-09T19:00:00Z', auto: true }],
    demoAccounts: clone(DEMO_ACCOUNT_LIST),
    credentials: buildCredentials(users),
  }
}
