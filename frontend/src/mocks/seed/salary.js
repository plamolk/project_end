// แบบเลื่อนขั้นและการมอบหมายผู้ประเมินสมมติ
import { levelsFromSum, nextId } from './util'

/** โปรไฟล์คะแนน: ผลรวมตอนที่ 1 (15 ข้อ), ประเด็นท้าทาย (3 ข้อ), ระดับองค์ 2, ผลรวมองค์ 3 (10 ข้อ) */
export const BANDS = {
  excellent: { s15: 54, s3: 12, c2: 4, s10: 40 }, // 92.00
  very_good: { s15: 48, s3: 12, c2: 4, s10: 40 }, // 86.00
  good: { s15: 45, s3: 9, c2: 4, s10: 30 }, // 75.50
  fair: { s15: 39, s3: 6, c2: 3, s10: 20 }, // 60.00
  improve: { s15: 34, s3: 6, c2: 3, s10: 20 }, // 55.00
}

const standardIds = (pa) => pa.indicators.filter((i) => i.part === 'standard').map((i) => i.id)
const challengeIds = (pa) => pa.indicators.filter((i) => i.part === 'challenge').map((i) => i.id)
const assignedIds = (pa) => pa.indicators.filter((i) => i.part === 'assigned').map((i) => i.id)
const conductIds = (pa) => pa.indicators.filter((i) => i.part === 'conduct').sort((a, b) => a.order - b.order).map((i) => i.id)

/** คะแนนของผู้ประเมินจากโปรไฟล์ · limitC1 = ให้คะแนนแค่ n ข้อแรก (ร่าง) */
export function evaluatorScores(pa, profile, { limitC1 = null, comment = '' } = {}) {
  const p1 = levelsFromSum(profile.s15, 15)
  const ch = levelsFromSum(profile.s3, 3)
  const c3 = profile.c3 || levelsFromSum(profile.s10, 10)
  const c1 = {}
  const ids = [...standardIds(pa), ...challengeIds(pa)]
  const levels = [...p1, ...ch]
  ids.forEach((id, i) => {
    if (limitC1 === null || i < limitC1) c1[id] = { level: levels[i], comment: i === 5 && comment ? comment : '' }
  })
  const partial = limitC1 !== null
  return {
    c1,
    c2: Object.fromEntries(assignedIds(pa).map((id) => [id, { level: partial ? null : profile.c2, comment: '' }])),
    c3: Object.fromEntries(conductIds(pa).map((id, i) => [id, { level: partial ? null : c3[i], comment: '' }])),
  }
}

/** คะแนนประเมินตนเองจากโปรไฟล์ · limitC1 = ประเมินแค่ n ข้อแรก */
export function selfScores(pa, profile, { limitC1 = null, c2 = true, c3 = true } = {}) {
  const p1 = levelsFromSum(profile.s15, 15)
  const ch = levelsFromSum(profile.s3, 3)
  const c3Levels = levelsFromSum(profile.s10, 10)
  const ids = [...standardIds(pa), ...challengeIds(pa)]
  const levels = [...p1, ...ch]
  const c1 = {}
  ids.forEach((id, i) => {
    const on = limitC1 === null || i < limitC1
    c1[id] = { level: on ? levels[i] : null, note: '' }
  })
  return {
    c1,
    c2: Object.fromEntries(assignedIds(pa).map((id) => [id, { level: c2 ? profile.c2 : null }])),
    c2Tasks: c2
      ? [{ id: nextId('c2'), title: 'จัดทำรายงานข้อมูลนักศึกษาประจำภาคเรียน', orderRef: 'คำสั่งวิทยาลัยที่ [ตัวอย่าง]/2569', result: 'จัดทำรายงานข้อมูลนักศึกษาประจำภาคเรียนครบทุกแผนก ส่งตามกำหนด', evidence: [] }]
      : [],
    c3: Object.fromEntries(
      conductIds(pa).map((id, i) => [id, c3
        ? { level: c3Levels[i], description: i === 0 ? 'ร่วมกิจกรรมวันสำคัญของชาติและศาสนาที่วิทยาลัยจัด' : 'ปฏิบัติตามระเบียบและแนวทางของวิทยาลัย', evidence: [] }
        : { level: null, description: '', evidence: [] }]),
    ),
  }
}

const headOf = (user, departments) => {
  const head = departments.find((d) => d.id === user.departmentId)?.headUserId
  return head && head !== user.id ? head : null
}

/** กรรมการตัวอย่างของรอบที่ปิดแล้ว: 6 คนเดิม (ผอ. ประธาน · รองฯ วิชาการ เลขานุการ · ที่เหลือกรรมการ) ให้คะแนนตัวอย่างเดิมไม่เปลี่ยน */
export function closedCommitteeOf(user, departments) {
  const ids = ['u-dir', 'u-dep1', 'u-dep2', 'u-dep3', 'u-dep4', headOf(user, departments)].filter(Boolean)
  return ids.map((evaluatorId, i) => ({ evaluatorId, role: i === 0 ? 'chair' : i === 1 ? 'secretary' : 'member' }))
}

/** กรรมการตัวอย่างของรอบที่เปิด: ผอ. ประธาน · รองฯ วิชาการ เลขานุการ · หัวหน้าแผนก (หรือรองฯ แผนงาน) กรรมการ */
export function openCommitteeOf(user, departments) {
  return [
    { evaluatorId: 'u-dir', role: 'chair' },
    { evaluatorId: 'u-dep1', role: 'secretary' },
    { evaluatorId: headOf(user, departments) || 'u-dep2', role: 'member' },
  ]
}

export function makeEvaluation(user, roundId, pa, { status = 'draft', submittedAt = null, self }) {
  return { id: `se-${user.id}-${roundId}`, userId: user.id, roundId, paId: pa.id, status, submittedAt, self }
}

export function makeAssignment(evaluation, evaluatorId, role, { status = 'pending', scores, summaryComment = '', confirmedAt = null }) {
  return {
    id: `as-${evaluation.id}-${evaluatorId}`,
    evaluationId: evaluation.id,
    evaluatorId,
    role,
    status,
    scores: scores || { c1: {}, c2: {}, c3: {} },
    summaryComment,
    signatureUrl: '',
    confirmedAt,
  }
}
