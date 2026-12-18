// คะแนนจากระเบียน mock · สูตรอยู่ใน src/domain
import { averageScores } from '@/domain/scoring'
import { scoresOf } from '@/domain/score-sheet'

export { scoresOf, ratedCount, withAllItems } from '@/domain/score-sheet'

/** ผลสุดท้าย = ค่าเฉลี่ยของผู้ประเมินที่ยืนยันแล้ว (ค่าตั้งต้น Q4) · ยังไม่มีคืน null */
export function finalScoresOf(db, evaluation) {
  const pa = db.get('paAgreements', evaluation.paId)
  const confirmed = db.find('assignments', (a) => a.evaluationId === evaluation.id && a.status === 'confirmed')
  if (!pa || !confirmed.length) return null
  return { ...averageScores(confirmed.map((a) => scoresOf(pa, a.scores))), evaluatorCount: confirmed.length }
}
