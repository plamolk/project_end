// สถานะและกฎการล็อก (README 5.2 + เอกสารออกแบบ 7.2.1, 8.3)
export const TRANSITIONS = Object.freeze({
  pa: { draft: ['submitted'] },
  salary: { draft: ['submitted'], submitted: ['draft', 'locked'], locked: ['completed'] },
  assignment: { pending: ['draft'], draft: ['confirmed'] },
  round: { draft: ['open'], open: ['closed'] },
})

export function canTransition(kind, from, to) {
  return Boolean(TRANSITIONS[kind]?.[from]?.includes(to))
}

export function hasEvaluationStarted(assignments = []) {
  return assignments.some((a) => a.status !== 'pending')
}

export function isPaTextLocked(pa, round1Assignments = []) {
  return pa?.status === 'submitted' && hasEvaluationStarted(round1Assignments)
}

/** เลยกำหนดเมื่อพ้น 23:59:59 ของวันกำหนดตามเวลาประเทศไทย (UTC+7) */
export function isPastDeadline(deadlineIso, now = new Date()) {
  if (!deadlineIso) return false
  const day = String(deadlineIso).slice(0, 10)
  const endOfDay = new Date(`${day}T23:59:59.999+07:00`)
  return now.getTime() > endOfDay.getTime()
}

export function isSalaryEditable(evaluation, assignments, round, now = new Date()) {
  if (!evaluation || !['draft', 'submitted'].includes(evaluation.status)) return false
  if (hasEvaluationStarted(assignments)) return false
  return !isPastDeadline(round?.teacherDeadline, now)
}

export function evidenceForRound(evidence = [], submittedAt = null) {
  if (!submittedAt) return evidence
  const cut = new Date(submittedAt).getTime()
  return evidence.filter((e) => new Date(e.addedAt).getTime() <= cut)
}
