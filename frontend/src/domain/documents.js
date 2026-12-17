// จัดข้อมูล PA1 และแบบประเมินตนเองให้เป็นแถวพร้อมพิมพ์ (ใช้ทั้งภาพตัวอย่างและตอนพิมพ์)
import { AREA_LABELS } from '@/constants/labels'
import { scoresOf } from './score-sheet'
import { semestersOf } from './fiscal'
import { evidenceForRound } from './status'

const levelOf = (v) => (v && typeof v.level === 'number' ? v.level : null)

/** หลักฐานทั้งหมดของ PA1 ตามลำดับตัวชี้วัด แล้วตามด้วยประเด็นท้าทาย */
function paEvidence(pa) {
  const order = new Map(pa.indicators.map((i, n) => [i.id, n]))
  const entries = [...(pa.entries || [])].sort((a, b) => (order.get(a.indicatorId) ?? 0) - (order.get(b.indicatorId) ?? 0))
  return [...entries.flatMap((e) => e.evidence || []), ...(pa.challenge?.evidence || [])]
}

export function buildPaDoc(pa) {
  const rows = pa.workload || []
  const categories = pa.indicators.filter((i) => i.part === 'workload')
  // ภาระงานแยกตามภาคเรียน (ปีงบมี 2 ภาคเรียน) · ชั่วโมงต่อสัปดาห์ไม่บวกข้ามภาคเรียน
  const semesters = semestersOf(pa.fiscalYear).map((semester) => {
    const workload = categories.map((i) => {
      const list = rows.filter((r) => r.semester === semester && r.categoryCode === i.code).map((r) => ({ title: r.title, detail: r.detail, hours: Number(r.hours) || 0 }))
      return { code: i.code, title: i.title, rows: list, hours: list.reduce((n, r) => n + r.hours, 0) }
    })
    return { semester, workload, totalHours: workload.reduce((n, w) => n + w.hours, 0) }
  })
  const filled = semesters.filter((s) => s.workload.some((w) => w.rows.length))
  const standard = pa.indicators.filter((i) => i.part === 'standard')
  const areas = [...new Set(standard.map((i) => i.area))].map((area) => ({
    area,
    title: AREA_LABELS[area],
    indicators: standard
      .filter((i) => i.area === area)
      .map((i) => ({
        code: i.code,
        title: i.title,
        entries: (pa.entries || [])
          .filter((e) => e.indicatorId === i.id)
          .map((e) => ({ tasks: e.tasks || '', outcomes: e.outcomes || '', indicatorText: e.indicatorText || '', evidence: e.evidence || [] })),
      })),
  }))
  const c = pa.challenge || {}
  return {
    semesters: filled.length ? filled : semesters.slice(0, 1),
    areas,
    challenge: {
      title: c.title || '', problem: c.problem || '', method: c.method || '',
      expectedQuantitative: c.expectedQuantitative || '', expectedQualitative: c.expectedQualitative || '',
      actualResult: c.actualResult || '', evidence: c.evidence || [],
    },
    evidence: paEvidence(pa),
  }
}

export function buildSelfDoc(pa, evaluation, c3Items) {
  const self = evaluation.self || {}
  const row = (i) => ({ code: i.code, title: i.title, level: levelOf(self.c1?.[i.id]), max: i.scale || 4 })
  const c3 = [...c3Items].sort((a, b) => a.order - b.order).map((item) => ({ order: item.order, title: item.text || item.title || '', level: levelOf(self.c3?.[item.id]) }))
  const scores = scoresOf(pa, { c1: self.c1, c2: self.c2, c3: Object.fromEntries(c3Items.map((item) => [item.id, self.c3?.[item.id] || { level: null }])) })
  const c3Evidence = c3Items.flatMap((item) => self.c3?.[item.id]?.evidence || [])
  const tasks = (self.c2?.tasks || []).map((t) => ({ title: t.title || '', orderRef: t.orderRef || '', result: t.result || '', evidence: t.evidence || [] }))
  return {
    part1: pa.indicators.filter((i) => i.part === 'standard').map(row),
    challenge: pa.indicators.filter((i) => i.part === 'challenge').map(row),
    c2: { level: levelOf(self.c2), tasks },
    c3,
    scores,
    // หลักฐานนับถึงเวลาที่ครูส่งแบบของรอบนี้ (ค่าตั้งต้น D8)
    evidence: evidenceForRound([...paEvidence(pa), ...tasks.flatMap((t) => t.evidence), ...c3Evidence], evaluation.submittedAt),
  }
}
