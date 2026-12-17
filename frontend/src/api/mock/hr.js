// api โหมดข้อมูลสมมติ · งานบุคลากร: รอบประเมิน ติดตามสถานะ ผู้ประเมิน
import { withLatency } from './latency'
import { getMockDb } from './store'
import { ApiError } from '../errors'
import { pushNotification } from './notifications'
import { audit } from './admin'
import { supervisorsOf } from '@/mocks/seed/salary'
import { paProgress } from '@/domain/pa-progress'
import { ratedCount, withAllC3, scoresOf } from '@/domain/score-sheet'
import { finalScoresOf } from './scores'
import { GRADES, gradeOf } from '@/domain/grade'
import { STANDING_SHORT } from '@/constants/labels'
import { daysLeft, formatThaiDate } from '@/utils/format'
import { LEVEL_DESCRIPTIONS_4, LEVEL_DESCRIPTIONS_C2 } from '@/mocks/seed/indicator-texts'

const roundLabel = (r) => `${r.fiscalYear} รอบ ${r.number}`
const SUBMITTED = ['submitted', 'locked', 'completed']
const byRound = (a, b) => b.fiscalYear * 10 + b.number - (a.fiscalYear * 10 + a.number)

/** ภาพรวมรอบที่เปิดอยู่ + ตารางติดตามรายคน */
export const getRoundsOverview = withLatency(() => {
  const db = getMockDb()
  const rounds = db.all('rounds').sort(byRound).map((r) => ({ ...r, label: roundLabel(r) }))
  const openRound = rounds.find((r) => r.status === 'open') || null
  const empty = { teachers: 0, paComplete: 0, salarySubmitted: 0, evaluatorsComplete: 0, confirmedAll: 0 }
  if (!openRound) return { openRound: null, rounds, daysLeft: null, counts: empty, rows: [] }
  const c3Items = db.all('c3Items')
  const evaluations = db.find('salaryEvaluations', (e) => e.roundId === openRound.id)
  const rows = evaluations.map((ev) => {
    const teacher = db.get('users', ev.userId)
    const dept = teacher.departmentId ? db.get('departments', teacher.departmentId) : null
    const pa = db.get('paAgreements', ev.paId)
    const p = paProgress(pa)
    const self = ratedCount(pa, withAllC3(ev.self, c3Items))
    const assignments = db.find('assignments', (a) => a.evaluationId === ev.id)
    return {
      evaluationId: ev.id,
      evaluationStatus: ev.status,
      paStatus: pa.status,
      teacher: { id: teacher.id, name: teacher.name },
      departmentId: teacher.departmentId,
      departmentName: dept?.name || '',
      standingLabel: STANDING_SHORT[teacher.standing] || '',
      paProgress: { done: p.done, total: p.total },
      selfProgress: { done: self.c1, total: self.c1Total },
      evaluators: assignments.map((a) => ({ assignmentId: a.id, userId: a.evaluatorId, name: db.get('users', a.evaluatorId)?.name || '', capacity: a.capacity, status: a.status })),
    }
  }).sort((a, b) => a.teacher.name.localeCompare(b.teacher.name, 'th'))
  const count = (fn) => rows.filter(fn).length
  return {
    openRound,
    rounds,
    daysLeft: daysLeft(openRound.teacherDeadline),
    counts: {
      teachers: rows.length,
      paComplete: count((r) => r.paStatus === 'submitted'),
      salarySubmitted: count((r) => SUBMITTED.includes(r.evaluationStatus)),
      evaluatorsComplete: count((r) => r.evaluators.length > 0 && r.evaluators.every((e) => e.status !== 'pending')),
      confirmedAll: count((r) => r.evaluationStatus === 'completed'),
    },
    rows,
  }
})

function roundDates(fiscalYear, number) {
  const g = Number(fiscalYear) - 543
  return number === 1 ? { startDate: `${g - 1}-10-01`, endDate: `${g}-03-31` } : { startDate: `${g}-04-01`, endDate: `${g}-09-30` }
}

function blankPa(db, user, fiscalYear) {
  // ชุดตัวชี้วัดเป็นสำเนา ณ วันเริ่ม (ค่าตั้งต้น D16)
  const indicators = db.find('indicators', (i) => i.standing === user.standing)
  return {
    id: `pa-${user.id}-${fiscalYear}`, userId: user.id, fiscalYear, standing: user.standing, indicators, teachingType: 'vocational',
    status: 'draft', submittedAt: null, workload: [], workloadEvidence: {}, entries: [],
    challenge: { title: '', problem: '', method: '', expectedQuantitative: '', expectedQualitative: '', actualResult: '', evidence: [] },
    signedFiles: [],
  }
}

function blankSelf(pa, c3Items) {
  return {
    c1: Object.fromEntries(pa.indicators.filter((i) => i.part !== 'workload').map((i) => [i.id, { level: null, note: '' }])),
    c2: { level: null, tasks: [] },
    c3: Object.fromEntries(c3Items.map((c) => [c.id, { level: null, description: '', evidence: [] }])),
  }
}

/** เปิดรอบใหม่ · จับรายชื่อผู้บังคับบัญชา ณ วันเปิดรอบ */
export const openRound = withLatency(({ fiscalYear, number, teacherDeadline, evaluatorDeadline, standings }) => {
  const db = getMockDb()
  if (db.find('rounds', (r) => r.status === 'open').length) throw new ApiError('CONFLICT', 'มีรอบที่เปิดอยู่แล้ว ปิดรอบเดิมก่อนจึงเปิดรอบใหม่ได้')
  const fy = Number(fiscalYear)
  const n = Number(number)
  if (!fy || ![1, 2].includes(n)) throw new ApiError('VALIDATION', 'เลือกปีงบประมาณและรอบให้ถูกต้อง')
  if (!teacherDeadline || !evaluatorDeadline) throw new ApiError('VALIDATION', 'กำหนดวันปิดของครูและของผู้ประเมิน')
  if (evaluatorDeadline < teacherDeadline) throw new ApiError('VALIDATION', 'วันปิดของผู้ประเมินต้องไม่ก่อนวันปิดของครู')
  if (!standings?.length) throw new ApiError('VALIDATION', 'เลือกวิทยฐานะที่เปิดอย่างน้อย 1 รายการ')
  const id = `${fy}-${n}`
  if (db.get('rounds', id)) throw new ApiError('CONFLICT', `มีรอบ ${fy} รอบ ${n} อยู่แล้ว`)
  const round = db.insert('rounds', { id, fiscalYear: fy, number: n, ...roundDates(fy, n), teacherDeadline, evaluatorDeadline, status: 'open', standings: [...standings] })
  const departments = db.all('departments')
  const leadership = db.all('leadership')
  const c3Items = db.all('c3Items')
  const teachers = db.all('users').filter((u) => u.roles.includes('teacher') && u.status !== 'disabled' && standings.includes(u.standing))
  for (const user of teachers) {
    let pa = db.get('paAgreements', `pa-${user.id}-${fy}`)
    if (!pa) pa = db.insert('paAgreements', blankPa(db, user, fy))
    const evaluation = db.insert('salaryEvaluations', { id: `se-${user.id}-${id}`, userId: user.id, roundId: id, paId: pa.id, status: 'draft', submittedAt: null, self: blankSelf(pa, c3Items) })
    for (const sup of supervisorsOf(user, departments, leadership)) {
      if (sup.evaluatorId === user.id) continue
      db.insert('assignments', { id: `as-${evaluation.id}-${sup.evaluatorId}`, evaluationId: evaluation.id, evaluatorId: sup.evaluatorId, capacity: sup.capacity, status: 'pending', scores: { c1: {}, c2: { level: null, comment: '' }, c3: {} }, summaryComment: '', signatureUrl: '', confirmedAt: null })
    }
    pushNotification(user.id, `เปิดรอบประเมิน ${roundLabel(round)} แล้ว ครูปิดรับ ${teacherDeadline}`, '/me/rounds')
  }
  audit(db, 'round.open', `เปิดรอบ ปีงบ ${fy} รอบ ${n}`, 'u-hr')
  return round
})

export const closeRound = withLatency((id) => {
  const db = getMockDb()
  const round = db.get('rounds', id)
  if (!round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  audit(db, 'round.close', `ปิดรอบ ปีงบ ${round.fiscalYear} รอบ ${round.number}`, 'u-hr')
  return db.update('rounds', id, { status: 'closed' })
})

/** ขยายเวลา (ค่าตั้งต้น L2.5: ขยายทั้งรอบ) */
export const extendRound = withLatency((id, { teacherDeadline, evaluatorDeadline }) => {
  const db = getMockDb()
  const round = db.get('rounds', id)
  if (!round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  if (evaluatorDeadline < teacherDeadline) throw new ApiError('VALIDATION', 'วันปิดของผู้ประเมินต้องไม่ก่อนวันปิดของครู')
  const saved = db.update('rounds', id, { teacherDeadline, evaluatorDeadline })
  audit(db, 'round.extend', `ขยายเวลารอบ ปีงบ ${round.fiscalYear} รอบ ${round.number}: ครูปิด ${formatThaiDate(teacherDeadline)} · ผู้ประเมินปิด ${formatThaiDate(evaluatorDeadline)}`, 'u-hr')
  return saved
})

/** คนที่เพิ่มเป็นผู้ประเมินได้: มีบทบาทผู้ประเมินหรือเป็นบุคคลภายนอก ไม่ใช่ตัวครู และยังไม่อยู่ในเคสนี้ */
export const listEvaluatorCandidates = withLatency((evaluationId) => {
  const db = getMockDb()
  const ev = db.get('salaryEvaluations', evaluationId)
  if (!ev) throw new ApiError('NOT_FOUND', 'ไม่พบแบบประเมินนี้')
  const taken = new Set(db.find('assignments', (a) => a.evaluationId === evaluationId).map((a) => a.evaluatorId))
  return db.all('users')
    .filter((u) => u.status !== 'disabled' && u.id !== ev.userId && !taken.has(u.id) && (u.roles.includes('evaluator') || u.type === 'external'))
    .map((u) => ({ id: u.id, name: u.name, type: u.type, org: u.org }))
})

export const addEvaluator = withLatency((evaluationId, userId) => {
  const db = getMockDb()
  const ev = db.get('salaryEvaluations', evaluationId)
  if (!ev) throw new ApiError('NOT_FOUND', 'ไม่พบแบบประเมินนี้')
  if (ev.userId === userId) throw new ApiError('VALIDATION', 'ครูประเมินตนเองในฐานะผู้ประเมินไม่ได้')
  const user = db.get('users', userId)
  if (!user || user.status === 'disabled') throw new ApiError('VALIDATION', 'ไม่พบผู้ใช้นี้ หรือบัญชีถูกปิดแล้ว')
  if (!user.roles.includes('evaluator') && user.type !== 'external') throw new ApiError('VALIDATION', 'บุคคลนี้ยังไม่มีบทบาทผู้ประเมิน ให้แอดมินเพิ่มบทบาทก่อน')
  if (db.find('assignments', (a) => a.evaluationId === evaluationId && a.evaluatorId === userId).length) throw new ApiError('VALIDATION', 'มีผู้ประเมินคนนี้อยู่แล้ว')
  if (ev.status === 'completed') throw new ApiError('CONFLICT', 'แบบนี้ประเมินครบแล้ว เพิ่มผู้ประเมินไม่ได้')
  audit(db, 'assignment.add', `เพิ่ม${user.name}เป็นผู้ประเมินของ${db.get('users', ev.userId)?.name || ''}`, 'u-hr')
  return db.insert('assignments', {
    id: `as-${evaluationId}-${userId}`, evaluationId, evaluatorId: userId, capacity: user.type === 'external' ? 'external' : 'added',
    status: 'pending', scores: { c1: {}, c2: { level: null, comment: '' }, c3: {} }, summaryComment: '', signatureUrl: '', confirmedAt: null,
  })
})

export const removeEvaluator = withLatency((assignmentId) => {
  const db = getMockDb()
  const a = db.get('assignments', assignmentId)
  if (!a) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ประเมินคนนี้ในเคส')
  if (a.status !== 'pending') throw new ApiError('CONFLICT', 'ผู้ประเมินคนนี้เริ่มให้คะแนนแล้ว ลบไม่ได้')
  db.remove('assignments', assignmentId)
  // คนที่เหลือยืนยันครบแล้ว → แบบของครูเสร็จ (เหมือนตอนผู้ประเมินคนสุดท้ายกดยืนยัน)
  const ev = db.get('salaryEvaluations', a.evaluationId)
  const rest = db.find('assignments', (x) => x.evaluationId === a.evaluationId)
  if (ev && ev.status !== 'completed' && rest.length && rest.every((x) => x.status === 'confirmed')) {
    db.update('salaryEvaluations', ev.id, { status: 'completed' })
    const round = db.get('rounds', ev.roundId)
    pushNotification(ev.userId, `ผลประเมินปีงบ ${roundLabel(round)} ประเมินครบแล้ว ดูบทสรุปได้`, `/me/summary?round=${round.id}`)
  }
  audit(db, 'assignment.remove', `ลบผู้ประเมิน${db.get('users', a.evaluatorId)?.name || ''}ออกจากเคส`, 'u-hr')
  return true
})

/** แจ้งเตือนครูในระบบ · คืนจำนวนที่แจ้ง */
export const remind = withLatency((teacherIds) => {
  const db = getMockDb()
  const ids = teacherIds || []
  for (const id of ids) pushNotification(id, 'งานบุคลากรแจ้งเตือน: กรอก PA1 และแบบประเมินเลื่อนขั้นให้ทันวันปิดรับ', '/me/rounds')
  if (ids.length) audit(db, 'remind', `แจ้งเตือนครู ${ids.length} คน: ${ids.map((id) => db.get('users', id)?.name || id).join(', ')}`, 'u-hr')
  return ids.length
})

/** สรุปคะแนนรวมของรอบ · คะแนนสุดท้าย = ค่าเฉลี่ยของผู้ประเมินที่ยืนยันแล้วทุกคน (ค่าตั้งต้น Q4) */
export const getSummary = withLatency((roundId, departmentId) => {
  const db = getMockDb()
  const rounds = db.all('rounds').sort(byRound).map((r) => ({ id: r.id, label: roundLabel(r), status: r.status }))
  const completedRounds = new Set(db.find('salaryEvaluations', (e) => e.status === 'completed').map((e) => e.roundId))
  const id = roundId || rounds.find((r) => completedRounds.has(r.id))?.id || rounds[0]?.id
  const round = db.get('rounds', id)
  if (!round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  const departments = db.all('departments')
  const rows = db.find('salaryEvaluations', (e) => e.roundId === id)
    .map((ev) => {
      const teacher = db.get('users', ev.userId)
      const pa = db.get('paAgreements', ev.paId)
      const dept = departments.find((d) => d.id === teacher.departmentId)
      const confirmed = ev.status === 'completed' ? db.find('assignments', (a) => a.evaluationId === ev.id && a.status === 'confirmed') : []
      const final = confirmed.length ? finalScoresOf(db, ev) : null
      return {
        evaluationId: ev.id,
        teacher: { id: teacher.id, name: teacher.name },
        departmentId: teacher.departmentId,
        departmentName: dept?.name || '',
        status: ev.status,
        scores: final,
        grade: final ? gradeOf(final.total) : null,
        selfTotal: pa?.status === 'submitted' ? scoresOf(pa, ev.self).total : null,
        evaluators: confirmed.map((a) => ({ name: db.get('users', a.evaluatorId)?.name || '', capacity: a.capacity, scores: scoresOf(pa, a.scores) })),
      }
    })
    .filter((r) => !departmentId || r.departmentId === departmentId)
    .sort((a, b) => (b.scores?.total ?? -1) - (a.scores?.total ?? -1) || a.teacher.name.localeCompare(b.teacher.name, 'th'))
  const distribution = GRADES.map((g) => ({ key: g.key, label: g.label, count: rows.filter((r) => r.grade?.key === g.key).length }))
  return {
    rounds,
    roundId: id,
    roundLabel: roundLabel(round),
    departments: departments.map((d) => ({ id: d.id, name: d.name })).sort((a, b) => a.name.localeCompare(b.name, 'th')),
    distribution,
    rows,
  }
})

// ---------- คลังตัวชี้วัด (มีผลกับ PA1 ที่เริ่มหลังจากนี้เท่านั้น: PA1 เก็บสำเนาไว้เอง D16) ----------
const PART_ORDER = { workload: 0, standard: 1, challenge: 2 }
const codeKey = (c) => String(c).split('.').map((n) => String(n).padStart(3, '0')).join('.')
const sortIndicators = (list) => list.sort((a, b) => PART_ORDER[a.part] - PART_ORDER[b.part] || codeKey(a.code).localeCompare(codeKey(b.code)))
const IND_FIELDS = ['title', 'description', 'suggestions', 'scale', 'evidenceRequired', 'area', 'code']

export const listIndicators = withLatency((standing) => sortIndicators(getMockDb().find('indicators', (i) => i.standing === standing)))

export const indicatorCounts = withLatency(() => {
  const all = getMockDb().all('indicators')
  return Object.fromEntries(['none', 'professional', 'senior_professional', 'expert', 'senior_expert'].map((s) => [s, all.filter((i) => i.standing === s).length]))
})

export const saveIndicator = withLatency((indicator) => {
  const db = getMockDb()
  const title = String(indicator.title || '').trim()
  if (!title) throw new ApiError('VALIDATION', 'กรอกชื่อตัวชี้วัด')
  if (![4, 5].includes(Number(indicator.scale))) throw new ApiError('VALIDATION', 'สเกลต้องเป็น 1–4 หรือ 1–5')
  if (!String(indicator.code || '').trim()) throw new ApiError('VALIDATION', 'กรอกเลขข้อ')
  const clean = Object.fromEntries(IND_FIELDS.filter((k) => k in indicator).map((k) => [k, indicator[k]]))
  clean.title = title
  clean.scale = Number(indicator.scale)
  clean.suggestions = (indicator.suggestions || []).map((s) => String(s).trim()).filter(Boolean)
  if (indicator.id && db.get('indicators', indicator.id)) {
    const current = db.get('indicators', indicator.id)
    if (current.usedCount > 0 && clean.code !== undefined && clean.code !== current.code) throw new ApiError('CONFLICT', 'ตัวชี้วัดนี้ถูกใช้แล้ว เปลี่ยนเลขข้อไม่ได้')
    const saved = db.update('indicators', indicator.id, clean)
    audit(db, 'indicator.update', `แก้ตัวชี้วัด ${STANDING_SHORT[saved.standing] || saved.standing} ข้อ ${saved.code} ${saved.title}`, 'u-hr')
    return saved
  }
  const id = `${indicator.standing}:${indicator.part}:${clean.code}`
  if (db.get('indicators', id)) throw new ApiError('CONFLICT', `มีข้อ ${clean.code} ในส่วนนี้อยู่แล้ว`)
  const saved = db.insert('indicators', { id, standing: indicator.standing, part: indicator.part, area: indicator.part === 'standard' ? Number(clean.area) || 1 : null, description: '', evidenceRequired: false, usedCount: 0, ...clean })
  audit(db, 'indicator.create', `เพิ่มตัวชี้วัด ${STANDING_SHORT[saved.standing] || saved.standing} ข้อ ${saved.code} ${saved.title}`, 'u-hr')
  return saved
})

export const deleteIndicator = withLatency((id) => {
  const db = getMockDb()
  const ind = db.get('indicators', id)
  if (!ind) throw new ApiError('NOT_FOUND', 'ไม่พบตัวชี้วัดนี้')
  if (ind.usedCount > 0) throw new ApiError('CONFLICT', 'ตัวชี้วัดนี้ถูกใช้แล้ว ลบไม่ได้ แก้ชื่อได้')
  db.remove('indicators', id)
  audit(db, 'indicator.delete', `ลบตัวชี้วัด ${STANDING_SHORT[ind.standing] || ind.standing} ข้อ ${ind.code} ${ind.title}`, 'u-hr')
  return true
})

export const copyIndicatorSet = withLatency((fromStanding, toStanding) => {
  const db = getMockDb()
  if (fromStanding === toStanding) throw new ApiError('VALIDATION', 'เลือกวิทยฐานะต้นทางที่ต่างจากปลายทาง')
  if (db.find('indicators', (i) => i.standing === toStanding).length) throw new ApiError('CONFLICT', 'วิทยฐานะนี้มีชุดตัวชี้วัดแล้ว')
  const source = db.find('indicators', (i) => i.standing === fromStanding)
  if (!source.length) throw new ApiError('VALIDATION', 'วิทยฐานะต้นทางยังไม่มีชุดตัวชี้วัด')
  for (const ind of source) db.insert('indicators', { ...ind, id: `${toStanding}:${ind.part}:${ind.code}`, standing: toStanding, usedCount: 0 })
  audit(db, 'indicator.copy', `คัดลอกชุดตัวชี้วัด ${source.length} รายการ จาก${STANDING_SHORT[fromStanding] || fromStanding} ไป${STANDING_SHORT[toStanding] || toStanding}`, 'u-hr')
  return sortIndicators(db.find('indicators', (i) => i.standing === toStanding))
})

export const listC3Items = withLatency(() => getMockDb().all('c3Items').sort((a, b) => a.order - b.order))

export const getC2Criteria = withLatency(() => [...LEVEL_DESCRIPTIONS_C2])

export const saveC3Item = withLatency((item) => {
  const db = getMockDb()
  const current = db.get('c3Items', item.id)
  if (!current) throw new ApiError('NOT_FOUND', 'ไม่พบรายการนี้')
  const text = String(item.text || '').trim()
  if (!text) throw new ApiError('VALIDATION', 'กรอกข้อความของรายการ')
  const saved = db.update('c3Items', item.id, { text, isPlaceholder: false })
  audit(db, 'c3.update', `แก้รายการองค์ 3 ข้อ ${saved.order}`, 'u-hr')
  return saved
})

// ---------- ข้อมูลการประเมินรายคน (งานบุคลากรและแอดมินดูได้อย่างเดียว: ขอบเขต 8.7.5) ----------
const CASE_CAPACITY_ORDER = ['director', 'deputy_academic', 'deputy_planning', 'deputy_resources', 'deputy_student_affairs', 'department_head', 'external', 'added']

/** PA1 หลักฐานทั้งหมด ประเมินตนเอง และคะแนนของผู้ประเมินทุกคนของครู 1 คนใน 1 รอบ */
export const getCase = withLatency((evaluationId) => {
  const db = getMockDb()
  const ev = db.get('salaryEvaluations', evaluationId)
  if (!ev) throw new ApiError('NOT_FOUND', 'ไม่พบแบบประเมินนี้')
  const teacher = db.get('users', ev.userId)
  const round = db.get('rounds', ev.roundId)
  const pa = db.get('paAgreements', ev.paId)
  const dept = teacher.departmentId ? db.get('departments', teacher.departmentId) : null
  const c3Items = db.all('c3Items').sort((a, b) => a.order - b.order)
  const evaluators = db.find('assignments', (a) => a.evaluationId === ev.id)
    .sort((a, b) => CASE_CAPACITY_ORDER.indexOf(a.capacity) - CASE_CAPACITY_ORDER.indexOf(b.capacity))
    .map((a, i) => {
      const levels = withAllC3(a.scores, c3Items)
      return { assignmentId: a.id, index: i + 1, name: db.get('users', a.evaluatorId)?.name || '', capacity: a.capacity, status: a.status, confirmedAt: a.confirmedAt, summaryComment: a.summaryComment || '', levels, totals: scoresOf(pa, levels) }
    })
  const confirmed = evaluators.filter((e) => e.status === 'confirmed')
  const average = confirmed.length ? finalScoresOf(db, ev) : null
  return {
    teacher: { id: teacher.id, name: teacher.name, standingLabel: STANDING_SHORT[teacher.standing] || '', departmentName: dept?.name || '' },
    round: { ...round, label: roundLabel(round) },
    pa,
    evaluation: { id: ev.id, status: ev.status, submittedAt: ev.submittedAt, self: withAllC3(ev.self, c3Items) },
    selfTotals: pa.status === 'submitted' ? scoresOf(pa, withAllC3(ev.self, c3Items)) : null,
    c3Items,
    levelDescriptions: { 4: [...LEVEL_DESCRIPTIONS_4], 5: [...LEVEL_DESCRIPTIONS_C2] },
    evaluators,
    average,
    averageComplete: ev.status === 'completed',
    grade: average ? gradeOf(average.total) : null,
  }
})
