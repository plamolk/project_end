import { withAllItems } from '@/domain/score-sheet'

// ให้ระดับประเมินตนเองครบทุกข้อ (ใช้ในเทสต์การส่ง)
export function completeSalary(db, evaluationId) {
  const ev = db.get('salaryEvaluations', evaluationId)
  const pa = db.get('paAgreements', ev.paId)
  const self = withAllItems(pa, structuredClone(ev.self))
  const fill = (map, level) => { for (const k of Object.keys(map)) map[k] = { ...map[k], level: map[k].level ?? level } }
  fill(self.c1, 3)
  fill(self.c2, 4)
  fill(self.c3, 3)
  return db.update('salaryEvaluations', evaluationId, { self })
}
