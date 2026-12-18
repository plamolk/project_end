// api โหมดข้อมูลสมมติ · ผู้ประเมิน
import { withLatency } from './latency'
import { getMockDb } from './store'
import { ApiError } from '../errors'
import { ratedCount, withAllItems } from './scores'
import { c3ItemsOf, assignedItemOf } from '@/domain/groups'
import { STANDING_SHORT, STANDING_LABELS } from '@/constants/labels'
import { evidenceForRound, isPastDeadline } from '@/domain/status'
import { pushNotification } from './notifications'
import { isCommitteeComplete } from '@/domain/committee'
import { LEVEL_DESCRIPTIONS_4, LEVEL_DESCRIPTIONS_C2 } from '@/mocks/seed/indicator-texts'

const roundLabel = (r) => `${r.fiscalYear} รอบ ${r.number}`
const TEACHER_SUBMITTED = ['submitted', 'locked', 'completed']

/** ครูที่ได้รับมอบหมายให้ประเมินในรอบ (ไม่ระบุ = รอบที่เปิดอยู่) · ไม่มีชื่อตัวเอง */
export const getQueue = withLatency((userId, roundId) => {
  const db = getMockDb()
  const round = roundId ? db.get('rounds', roundId) : db.find('rounds', (r) => r.status === 'open')[0]
  if (!round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  const evaluations = new Map(db.find('salaryEvaluations', (e) => e.roundId === round.id).map((e) => [e.id, e]))
  const items = db.find('assignments', (a) => a.evaluatorId === userId && evaluations.has(a.evaluationId))
    .map((a) => {
      const ev = evaluations.get(a.evaluationId)
      const teacher = db.get('users', ev.userId)
      const pa = db.get('paAgreements', ev.paId)
      const dept = teacher.departmentId ? db.get('departments', teacher.departmentId) : null
      const r = ratedCount(pa, a.scores)
      return {
        assignmentId: a.id,
        teacher: { id: teacher.id, name: teacher.name },
        departmentName: dept?.name || '',
        standingLabel: STANDING_SHORT[teacher.standing] || '',
        role: a.role,
        external: db.get('users', a.evaluatorId)?.type === 'external',
        committeeComplete: isCommitteeComplete(db.find('assignments', (x) => x.evaluationId === a.evaluationId)),
        teacherSubmitted: TEACHER_SUBMITTED.includes(ev.status),
        status: a.status,
        progress: { done: r.c1 + r.c2 + r.c3, total: r.c1Total + r.c2Total + r.c3Total },
      }
    })
    .filter((i) => i.teacher.id !== userId)
    .sort((x, y) => Number(y.teacherSubmitted) - Number(x.teacherSubmitted) || x.teacher.name.localeCompare(y.teacher.name, 'th'))
  const count = (s) => items.filter((i) => i.status === s).length
  return {
    round: { ...round, label: roundLabel(round) },
    deadline: round.evaluatorDeadline,
    counts: { all: items.length, pending: count('pending'), draft: count('draft'), confirmed: count('confirmed') },
    items,
  }
})

function caseContext(db, userId, assignmentId) {
  const assignment = db.get('assignments', assignmentId)
  if (!assignment) throw new ApiError('NOT_FOUND', 'ไม่พบเคสนี้')
  if (userId && assignment.evaluatorId !== userId) throw new ApiError('FORBIDDEN', 'ไม่มีสิทธิ์เข้าเคสนี้')
  // ด่านกรรมการไม่ครบ 3 บทบาท (README 3.3): ยังเปิดเคส บันทึก หรือยืนยันไม่ได้
  if (!isCommitteeComplete(db.find('assignments', (a) => a.evaluationId === assignment.evaluationId))) throw new ApiError('FORBIDDEN', 'กรรมการของครูคนนี้ยังไม่ครบ 3 บทบาท')
  const evaluation = db.get('salaryEvaluations', assignment.evaluationId)
  if (!TEACHER_SUBMITTED.includes(evaluation.status)) throw new ApiError('FORBIDDEN', 'ครูยังไม่ส่งแบบประเมิน')
  const round = db.get('rounds', evaluation.roundId)
  const pa = db.get('paAgreements', evaluation.paId)
  return { assignment, evaluation, round, pa }
}

const filterEvidence = (pa, submittedAt) => ({
  ...pa,
  entries: pa.entries.map((e) => ({ ...e, evidence: evidenceForRound(e.evidence, submittedAt) })),
  challenge: { ...pa.challenge, evidence: evidenceForRound(pa.challenge?.evidence, submittedAt) },
})

/** เคสให้คะแนน · ผู้ประเมินไม่เห็นคะแนนของผู้ประเมินคนอื่น (ค่าตั้งต้น L5.3) · หลักฐานกรองตามเวลาที่ครูส่ง (D8) */
export const getCase = withLatency((userId, assignmentId) => {
  const db = getMockDb()
  const { assignment, evaluation, round, pa } = caseContext(db, userId, assignmentId)
  const teacher = db.get('users', evaluation.userId)
  const dept = teacher.departmentId ? db.get('departments', teacher.departmentId) : null
  const me = db.get('users', assignment.evaluatorId)
  const editable = assignment.status !== 'confirmed' && round.status === 'open' && !isPastDeadline(round.evaluatorDeadline)
  return {
    teacher: { id: teacher.id, name: teacher.name, standingLabel: STANDING_LABELS[teacher.standing] || '', departmentName: dept?.name || '' },
    round: { ...round, label: roundLabel(round) },
    pa: filterEvidence(pa, evaluation.submittedAt),
    evaluation: { id: evaluation.id, status: evaluation.status, submittedAt: evaluation.submittedAt, self: evaluation.self },
    c3Items: c3ItemsOf(pa),
    c2Item: assignedItemOf(pa),
    assignment: { ...assignment, scores: withAllItems(pa, assignment.scores) },
    profileSignature: me?.signatureUrl || '',
    levelDescriptions: { 4: [...LEVEL_DESCRIPTIONS_4], 5: [...LEVEL_DESCRIPTIONS_C2] },
    editable,
  }
})

/** บันทึกร่าง · ครั้งแรกเปลี่ยน pending→draft และล็อกแบบของครู (submitted→locked) */
export const saveScores = withLatency((assignmentId, patch) => {
  const db = getMockDb()
  const { assignment, evaluation, round } = caseContext(db, null, assignmentId)
  if (assignment.status === 'confirmed') throw new ApiError('CONFLICT', 'ยืนยันผลแล้ว แก้ไขได้โดยแอดมินเท่านั้น')
  if (round.status !== 'open' || isPastDeadline(round.evaluatorDeadline)) throw new ApiError('FORBIDDEN', 'เลยวันปิดการประเมินแล้ว')
  const next = { scores: patch.scores ?? assignment.scores, status: 'draft' }
  if ('summaryComment' in (patch || {})) next.summaryComment = patch.summaryComment
  if (evaluation.status === 'submitted') db.update('salaryEvaluations', evaluation.id, { status: 'locked' })
  return db.update('assignments', assignmentId, next)
})

/** ยืนยันส่งผล · ต้องครบทุกข้อและมีลายเซ็น · คนสุดท้ายยืนยันแล้วแบบของครูเป็น completed */
export const confirm = withLatency((assignmentId, { summaryComment = '', signatureUrl = '' } = {}) => {
  const db = getMockDb()
  const { assignment, evaluation, round, pa } = caseContext(db, null, assignmentId)
  if (assignment.status === 'confirmed') return assignment
  if (round.status !== 'open' || isPastDeadline(round.evaluatorDeadline)) throw new ApiError('FORBIDDEN', 'เลยวันปิดการประเมินแล้ว')
  const r = ratedCount(pa, assignment.scores)
  const missing = r.c1Total - r.c1 + (r.c2Total - r.c2) + (r.c3Total - r.c3)
  if (missing) throw new ApiError('VALIDATION', `ยังให้คะแนนไม่ครบ ขาดอีก ${missing} ข้อ`, { missing })
  if (!signatureUrl) throw new ApiError('VALIDATION', 'ต้องมีลายเซ็นก่อนยืนยันผล')
  const saved = db.update('assignments', assignmentId, { status: 'confirmed', summaryComment, signatureUrl, confirmedAt: new Date().toISOString() })
  if (evaluation.status === 'submitted') db.update('salaryEvaluations', evaluation.id, { status: 'locked' })
  const all = db.find('assignments', (a) => a.evaluationId === evaluation.id)
  if (all.every((a) => a.status === 'confirmed')) {
    db.update('salaryEvaluations', evaluation.id, { status: 'completed' })
    pushNotification(evaluation.userId, `ผลประเมินปีงบ ${roundLabel(round)} ประเมินครบแล้ว ดูบทสรุปได้`, `/me/summary?round=${round.id}`)
  }
  return saved
})
