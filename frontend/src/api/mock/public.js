// api โหมดข้อมูลสมมติ · หน้าแชร์บทสรุป (ไม่ต้องเข้าสู่ระบบเมื่อแชร์แบบสาธารณะ)
import { withLatency } from './latency'
import { getMockDb } from './store'
import { finalScoresOf } from './scores'
import { gradeOf } from '@/domain/grade'
import { isPastDeadline } from '@/domain/status'
import { COLLEGE_NAME, STANDING_LABELS } from '@/constants/labels'

function canViewAsEvaluator(db, viewer, share) {
  if (!viewer) return false
  if (viewer.userId === share.userId) return true
  if (['hr', 'admin'].includes(viewer.role)) return true
  const evaluation = db.find('salaryEvaluations', (e) => e.userId === share.userId && e.roundId === share.roundId)[0]
  return Boolean(evaluation && db.find('assignments', (a) => a.evaluationId === evaluation.id && a.evaluatorId === viewer.userId).length)
}

/**
 * ข้อมูลหน้าแชร์ · ส่งเฉพาะฟิลด์ที่เปิดเผยได้ (ไม่มีเลขบัตรประชาชน เงินเดือน อีเมล เบอร์โทร)
 * @returns {{ status: 'ok'|'expired'|'login_required'|'forbidden', data?: object }}
 */
export const getShare = withLatency((token, viewer = null) => {
  const db = getMockDb()
  const share = db.get('shares', token)
  if (!share || share.revoked || (share.expiresAt && isPastDeadline(share.expiresAt))) return { status: 'expired' }
  if (share.visibility === 'private' && viewer?.userId !== share.userId) return { status: viewer ? 'forbidden' : 'login_required' }
  if (share.visibility === 'evaluators') {
    if (!viewer) return { status: 'login_required' }
    if (!canViewAsEvaluator(db, viewer, share)) return { status: 'forbidden' }
  }
  const user = db.get('users', share.userId)
  const round = db.get('rounds', share.roundId)
  const evaluation = db.find('salaryEvaluations', (e) => e.userId === share.userId && e.roundId === share.roundId)[0]
  const pa = evaluation ? db.get('paAgreements', evaluation.paId) : null
  const final = evaluation?.status === 'completed' ? finalScoresOf(db, evaluation) : null
  const files = pa ? [...pa.entries.flatMap((e) => e.evidence || []), ...(pa.challenge?.evidence || [])] : []
  const dept = user?.departmentId ? db.get('departments', user.departmentId) : null
  return {
    status: 'ok',
    data: {
      collegeName: COLLEGE_NAME,
      teacher: { name: user?.name || '', standingLabel: STANDING_LABELS[user?.standing] || '', departmentName: dept?.name || '' },
      roundLabel: round ? `${round.fiscalYear} รอบ ${round.number}` : '',
      scores: final ? { c1Part1: final.c1Part1, c1Part2: final.c1Part2, c1: final.c1, c2: final.c2, c3: final.c3, total: final.total } : null,
      grade: final ? gradeOf(final.total).label : null,
      evidence: share.showEvidenceFiles ? { count: files.length, files: files.map(({ id, name, mime, caption, kind, url }) => ({ id, name, mime, caption, kind, url })) } : { count: files.length },
    },
  }
})
