// ให้ระดับประเมินตนเองครบทุกข้อ (ใช้ในเทสต์การส่ง)
export function completeSalary(db, evaluationId) {
  const ev = db.get('salaryEvaluations', evaluationId)
  const self = structuredClone(ev.self)
  for (const k of Object.keys(self.c1)) self.c1[k] = { ...self.c1[k], level: self.c1[k].level ?? 3 }
  self.c2 = { ...self.c2, level: self.c2.level ?? 4 }
  for (const k of Object.keys(self.c3)) self.c3[k] = { ...self.c3[k], level: self.c3[k].level ?? 3 }
  return db.update('salaryEvaluations', evaluationId, { self })
}
