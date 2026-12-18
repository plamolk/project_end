// ความครบของ PA1 (เอกสารออกแบบ 7.2.3) · ตัวนับ = ภาระงาน 4 + ตัวชี้วัด 15 + ประเด็นท้าทาย 3
export const STANDARD_CODES = Object.freeze(['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3'])
export const WORKLOAD_CODES = Object.freeze(['1.1', '1.2', '1.3', '1.4'])
export const CHALLENGE_CODES = Object.freeze(['method', 'quantitative', 'qualitative'])

const filled = (v) => typeof v === 'string' && v.trim() !== ''

export function itemKeyOf(indicator) {
  if (indicator.part === 'workload') return `workload-${indicator.code}`
  if (indicator.part === 'standard') return `ind-${indicator.code}`
  return `challenge-${indicator.code}`
}

export function groupOf(indicator) {
  if (indicator.part === 'workload') return 'workload'
  if (indicator.part === 'standard') return `area${indicator.area}`
  return 'challenge'
}

function statusOf(indicator, pa) {
  if (indicator.part === 'workload') {
    const ok = (pa.workload || []).some((r) => r.categoryCode === indicator.code && Number(r.hours) > 0)
    return ok ? 'done' : 'empty'
  }
  if (indicator.part === 'standard') {
    const entries = (pa.entries || []).filter((e) => e.indicatorId === indicator.id)
    const complete = entries.filter((e) => filled(e.tasks) && filled(e.outcomes) && filled(e.indicatorText))
    if (complete.length === 0) return 'empty'
    if (indicator.evidenceRequired && !complete.some((e) => (e.evidence || []).length > 0)) return 'missing_evidence'
    return 'done'
  }
  const c = pa.challenge || {}
  const rules = {
    method: filled(c.title) && filled(c.problem) && filled(c.method),
    quantitative: filled(c.expectedQuantitative),
    qualitative: filled(c.expectedQualitative),
  }
  return rules[indicator.code] ? 'done' : 'empty'
}

const PART_ORDER = { workload: 0, standard: 1, challenge: 2 }

/** ข้อของ PA1 = ภาระงาน + ตัวชี้วัดตามมาตรฐาน + ประเด็นท้าทาย (ข้อองค์ 2–3 อยู่ในหน้าเลื่อนขั้น) */
export const PA1_PARTS = Object.freeze(['workload', 'standard', 'challenge'])

export function paProgress(pa) {
  const indicators = (pa.indicators || []).filter((i) => PA1_PARTS.includes(i.part)).sort((a, b) => PART_ORDER[a.part] - PART_ORDER[b.part])
  const items = indicators.map((ind) => ({ key: itemKeyOf(ind), group: groupOf(ind), status: statusOf(ind, pa) }))
  return { done: items.filter((i) => i.status === 'done').length, total: items.length, items }
}

export function isPaComplete(pa) {
  const p = paProgress(pa)
  return p.total > 0 && p.done === p.total
}
