// เติม PA1 สมมติให้ครบ 22 รายการ (ใช้ในเทสต์การส่ง)
export function completePa(db, paId) {
  const pa = db.get('paAgreements', paId)
  const [sem] = [...new Set(pa.workload.map((r) => r.semester))]
  const workload = [...pa.workload]
  for (const code of ['1.1', '1.2', '1.3', '1.4']) {
    if (!workload.some((r) => r.categoryCode === code && r.hours > 0)) workload.push({ id: `wl-t-${code}`, semester: sem || `2/${pa.fiscalYear - 1}`, categoryCode: code, title: 'รายการทดสอบ', detail: '-', hours: 1 })
  }
  const entries = [...pa.entries]
  for (const ind of pa.indicators.filter((i) => i.part === 'standard')) {
    const ok = entries.some((e) => e.indicatorId === ind.id && e.tasks && e.outcomes && e.indicatorText)
    if (!ok) entries.push({ id: `pe-t-${ind.code}`, indicatorId: ind.id, tasks: 'งานทดสอบ', outcomes: 'ผลทดสอบ', indicatorText: 'ตัวชี้วัดทดสอบ', evidence: [] })
  }
  const challenge = { ...pa.challenge, title: pa.challenge.title || 'เรื่องทดสอบ', problem: pa.challenge.problem || 'ปัญหา', method: pa.challenge.method || 'วิธีการ', expectedQuantitative: pa.challenge.expectedQuantitative || 'ร้อยละ 70', expectedQualitative: pa.challenge.expectedQualitative || 'ดีขึ้น' }
  return db.update('paAgreements', paId, { workload, entries, challenge })
}
