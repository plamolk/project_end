import { scoredItemsOf, groupOfItem } from '@/domain/groups'

// ให้คะแนนผู้ประเมินครบทุกข้อ (ใช้ในเทสต์การยืนยันผล) · องค์ 2 ได้ระดับ 4
export function completeAssignment(db, assignmentId, level = 3) {
  const a = db.get('assignments', assignmentId)
  const ev = db.get('salaryEvaluations', a.evaluationId)
  const pa = db.get('paAgreements', ev.paId)
  const scores = { c1: {}, c2: {}, c3: {} }
  for (const item of scoredItemsOf(pa)) {
    const c = groupOfItem(pa, item).component
    scores[`c${c}`][item.id] = { level: c === 2 ? 4 : level, comment: '' }
  }
  return db.update('assignments', assignmentId, { status: 'draft', scores })
}
