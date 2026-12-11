// ให้คะแนนผู้ประเมินครบทุกข้อ (ใช้ในเทสต์การยืนยันผล)
export function completeAssignment(db, assignmentId, level = 3) {
  const a = db.get('assignments', assignmentId)
  const ev = db.get('salaryEvaluations', a.evaluationId)
  const pa = db.get('paAgreements', ev.paId)
  const c1 = Object.fromEntries(pa.indicators.filter((i) => i.part !== 'workload').map((i) => [i.id, { level, comment: '' }]))
  const c3 = Object.fromEntries(db.all('c3Items').map((c) => [c.id, { level, comment: '' }]))
  return db.update('assignments', assignmentId, { status: 'draft', scores: { c1, c2: { level: 4, comment: '' }, c3 } })
}
