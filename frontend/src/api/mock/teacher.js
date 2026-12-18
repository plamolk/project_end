// api โหมดข้อมูลสมมติ · ครู
import { withLatency } from './latency'
import { sortByRole } from '@/domain/committee'
import { getMockDb } from './store'
import { ApiError } from '../errors'
import { paProgress } from '@/domain/pa-progress'
import { gradeOf } from '@/domain/grade'
import { finalScoresOf, ratedCount, scoresOf } from './scores'
import { c3ItemsOf, assignedItemOf } from '@/domain/groups'
import { pushNotification } from './notifications'
import { formatThaiDate } from '@/utils/format'
import { isPaTextLocked, isPastDeadline, hasEvaluationStarted } from '@/domain/status'
import { LEVEL_DESCRIPTIONS_4, LEVEL_DESCRIPTIONS_C2 } from '@/mocks/seed/indicator-texts'
import { COLLEGE_NAME, STANDING_LABELS } from '@/constants/labels'


const roundLabel = (r) => `${r.fiscalYear} รอบ ${r.number}`

function stepsFor(round, pa, evaluation, assignments) {
  const progress = pa ? paProgress(pa) : { done: 0, total: 22 }
  const paDone = pa?.status === 'submitted'
  const s = evaluation?.status || 'not_open'
  const salaryDone = ['submitted', 'locked', 'completed'].includes(s)
  const confirmed = assignments.filter((a) => a.status === 'confirmed').length
  const rated = pa && evaluation?.self ? ratedCount(pa, evaluation.self) : { c1: 0, c1Total: 18 }
  return [
    paDone
      ? { label: 'PA1 ข้อตกลงในการพัฒนางาน', status: 'done', detail: `ส่งแล้ว ${formatThaiDate(pa.submittedAt)}`, to: `/me/pa/${round.fiscalYear}` }
      : { label: 'PA1 ข้อตกลงในการพัฒนางาน', status: 'current', detail: `กรอกแล้ว ${progress.done} / ${progress.total}`, to: `/me/pa/${round.fiscalYear}` },
    !paDone
      ? { label: 'ประเมินเลื่อนขั้นเงินเดือน', status: 'locked', detail: 'เปิดเมื่อส่ง PA1 แล้ว' }
      : salaryDone
        ? { label: 'ประเมินเลื่อนขั้นเงินเดือน', status: 'done', detail: `ส่งให้ผู้ประเมินแล้ว ${formatThaiDate(evaluation.submittedAt)}`, to: `/me/salary/${round.id}` }
        : { label: 'ประเมินเลื่อนขั้นเงินเดือน', status: 'current', detail: `องค์ 1 ประเมินตนเองแล้ว ${rated.c1} / ${rated.c1Total} ข้อ`, to: `/me/salary/${round.id}` },
    s === 'completed'
      ? { label: 'ผู้ประเมินให้คะแนน', status: 'done', detail: `ยืนยันครบ ${confirmed} / ${assignments.length} คน` }
      : ['submitted', 'locked'].includes(s)
        ? { label: 'ผู้ประเมินให้คะแนน', status: 'current', detail: `ยืนยันแล้ว ${confirmed} / ${assignments.length} คน` }
        : { label: 'ผู้ประเมินให้คะแนน', status: 'locked', detail: 'เริ่มเมื่อส่งแบบเลื่อนขั้นแล้ว' },
    s === 'completed'
      ? { label: 'ผลรวมและบทสรุป', status: 'current', detail: 'ดูผลและดาวน์โหลดบทสรุปได้', to: `/me/summary?round=${round.id}` }
      : { label: 'ผลรวมและบทสรุป', status: 'locked', detail: 'ดูได้เมื่อผู้ประเมินยืนยันครบ' },
  ]
}

function nextActionFor(round, pa, evaluation) {
  if (!pa || pa.status !== 'submitted') return { label: 'ทำ PA1 ต่อ', to: `/me/pa/${round.fiscalYear}` }
  const s = evaluation?.status
  if (!s || s === 'draft' || s === 'not_open') return { label: 'ประเมินตนเองต่อ', to: `/me/salary/${round.id}` }
  if (s === 'completed') return { label: 'ดูบทสรุป', to: `/me/summary?round=${round.id}` }
  return { label: 'ดูสถานะการประเมิน', to: `/me/salary/${round.id}` }
}

/** ข้อมูลหน้า "รอบประเมินของฉัน" */
export const getDashboard = withLatency((userId) => {
  const db = getMockDb()
  const user = db.get('users', userId)
  if (!user) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ใช้')
  const dept = user.departmentId ? db.get('departments', user.departmentId) : null
  const rounds = db.all('rounds')
  const evaluations = db.find('salaryEvaluations', (e) => e.userId === userId)

  const open = rounds.find((r) => r.status === 'open' && r.standings.includes(user.standing) && evaluations.some((e) => e.roundId === r.id)) || null
  let steps = []
  let nextAction = null
  let signedFileMissing = false
  let paSummary = null
  if (open) {
    const pa = db.find('paAgreements', (p) => p.userId === userId && p.fiscalYear === open.fiscalYear)[0] || null
    const evaluation = evaluations.find((e) => e.roundId === open.id) || null
    const assignments = evaluation ? db.find('assignments', (a) => a.evaluationId === evaluation.id) : []
    steps = stepsFor(open, pa, evaluation, assignments)
    nextAction = nextActionFor(open, pa, evaluation)
    signedFileMissing = pa?.status === 'submitted' && !(pa.signedFiles || []).length
    paSummary = pa ? { ...paProgress(pa), status: pa.status } : null
  }

  const history = evaluations
    .filter((e) => e.status === 'completed' && rounds.find((r) => r.id === e.roundId)?.status === 'closed')
    .map((e) => {
      const r = rounds.find((x) => x.id === e.roundId)
      const final = finalScoresOf(db, e)
      return { roundId: r.id, label: roundLabel(r), total: final?.total ?? null, grade: final ? gradeOf(final.total).label : null, gradeKey: final ? gradeOf(final.total).key : null, evaluatorCount: final?.evaluatorCount ?? 0, sortKey: r.fiscalYear * 10 + r.number }
    })
    .sort((a, b) => b.sortKey - a.sortKey)

  const notifications = db.find('notifications', (n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3)

  return {
    profile: { name: user.name, standing: user.standing, departmentName: dept?.name || '' },
    currentRound: open ? { ...open, label: roundLabel(open) } : null,
    steps,
    nextAction,
    paSummary,
    history,
    signedFileMissing,
    notifications,
  }
})

// ---------- PA1 ----------
const CHALLENGE_TEXT = ['title', 'problem', 'method', 'expectedQuantitative', 'expectedQualitative']
const ENTRY_TEXT = ['id', 'indicatorId', 'tasks', 'outcomes', 'indicatorText']
const ALLOWED = ['teachingType', 'workload', 'workloadEvidence', 'entries', 'challenge', 'signedFiles']

function paContext(db, userId, fiscalYear) {
  const user = db.get('users', userId)
  const all = db.find('paAgreements', (p) => p.userId === userId)
  const fy = fiscalYear ? Number(fiscalYear) : null
  let pa = null
  if (fy) pa = all.find((p) => p.fiscalYear === fy) || null
  else {
    const open = db.find('rounds', (r) => r.status === 'open' && r.standings.includes(user?.standing))[0]
    pa = (open && all.find((p) => p.fiscalYear === open.fiscalYear)) || all.sort((a, b) => b.fiscalYear - a.fiscalYear)[0] || null
  }
  if (!pa) throw new ApiError('NOT_FOUND', fy ? `ไม่พบ PA1 ของปีงบประมาณ ${fy}` : 'ยังไม่มี PA1')
  const rounds = db.find('rounds', (r) => r.fiscalYear === pa.fiscalYear).sort((a, b) => a.number - b.number)
  const active = rounds.find((r) => r.status === 'open') || rounds[rounds.length - 1] || null
  const round1 = rounds.find((r) => r.number === 1)
  const ev1 = round1 ? db.find('salaryEvaluations', (e) => e.userId === userId && e.roundId === round1.id)[0] : null
  const round1Assignments = ev1 ? db.find('assignments', (a) => a.evaluationId === ev1.id) : []
  // ผู้เห็นชอบ PA1 = ผู้อำนวยการ ณ วันที่ครูส่ง · ยังไม่ส่ง = ผู้อำนวยการปัจจุบัน
  const directorId = db.get('committeeDefaults', 'default')?.directorId
  const signerName = pa.approverName || (directorId ? db.get('users', directorId)?.name || '' : '')
  return { pa, round1Assignments, teacherDeadline: active?.teacherDeadline || null, roundOpen: active?.status === 'open', signerName }
}

/** PA1 ของปีงบ (ไม่ระบุปี = ปีของรอบที่เปิดอยู่) */
export const getPa = withLatency((userId, fiscalYear) => {
  const { pa, round1Assignments, teacherDeadline, roundOpen, signerName } = paContext(getMockDb(), userId, fiscalYear)
  // ครูไม่เห็นรายชื่อกรรมการ (อาจารย์ 18 ธ.ค.) · ส่งแค่ว่ากรรมการรอบ 1 เริ่มให้คะแนนแล้วหรือยัง
  return { pa, round1Started: hasEvaluationStarted(round1Assignments), teacherDeadline, roundOpen, signerName }
})

const textOfEntries = (entries = []) => JSON.stringify(entries.map((e) => ENTRY_TEXT.map((k) => e[k] ?? '')))
const textOfChallenge = (c = {}) => JSON.stringify(CHALLENGE_TEXT.map((k) => c[k] ?? ''))
const textOfWorkload = (rows = []) => JSON.stringify(rows.map((r) => [r.id, r.semester, r.categoryCode, r.title, r.detail, r.hours]))

/** บันทึกบางส่วนของ PA1 · ล็อกข้อความแล้วแก้ได้เฉพาะหลักฐานและผลที่เกิดขึ้นจริง */
export const savePa = withLatency((userId, fiscalYear, patch) => {
  const db = getMockDb()
  const { pa, round1Assignments, teacherDeadline, roundOpen } = paContext(db, userId, fiscalYear)
  if (!roundOpen || isPastDeadline(teacherDeadline)) throw new ApiError('FORBIDDEN', 'เลยวันปิดรับแล้ว แก้ไขไม่ได้')
  const clean = Object.fromEntries(Object.entries(patch || {}).filter(([k]) => ALLOWED.includes(k)))
  if (isPaTextLocked(pa, round1Assignments)) {
    const touched =
      ('teachingType' in clean && clean.teachingType !== pa.teachingType) ||
      ('workload' in clean && textOfWorkload(clean.workload) !== textOfWorkload(pa.workload)) ||
      ('entries' in clean && textOfEntries(clean.entries) !== textOfEntries(pa.entries)) ||
      ('challenge' in clean && textOfChallenge(clean.challenge) !== textOfChallenge(pa.challenge))
    if (touched) throw new ApiError('CONFLICT', 'ข้อตกลงล็อกแล้ว แก้ได้เฉพาะหลักฐานและผลที่เกิดขึ้นจริง')
  }
  return db.update('paAgreements', pa.id, clean)
})

/** ส่ง PA1 · ไม่ครบ → VALIDATION พร้อมรายการที่ขาด · ส่งแล้วคืนค่าเดิม (กดซ้ำไม่สร้างซ้ำ) */
export const submitPa = withLatency((userId, fiscalYear) => {
  const db = getMockDb()
  const { pa, teacherDeadline, roundOpen } = paContext(db, userId, fiscalYear)
  if (pa.status === 'submitted') return pa
  if (!roundOpen || isPastDeadline(teacherDeadline)) throw new ApiError('FORBIDDEN', 'เลยวันปิดรับแล้ว ส่งไม่ได้')
  const missing = paProgress(pa).items.filter((i) => i.status !== 'done').map((i) => i.key)
  if (missing.length) throw new ApiError('VALIDATION', `ยังกรอกไม่ครบ ขาด ${missing.length} รายการ`, { missing })
  const directorId = db.get('committeeDefaults', 'default')?.directorId
  const approverName = directorId ? db.get('users', directorId)?.name || '' : ''
  const saved = db.update('paAgreements', pa.id, { status: 'submitted', submittedAt: new Date().toISOString(), approverName })
  const open = db.find('rounds', (r) => r.status === 'open' && r.fiscalYear === pa.fiscalYear)[0]
  if (open) pushNotification(userId, 'ส่ง PA1 แล้ว เริ่มประเมินตนเองในหน้าเลื่อนขั้นได้', `/me/salary/${open.id}`)
  return saved
})

// ---------- แบบประเมินเลื่อนขั้น ----------
function salaryContext(db, userId, roundId) {
  const user = db.get('users', userId)
  const evaluations = db.find('salaryEvaluations', (e) => e.userId === userId)
  let round = null
  if (roundId) round = db.get('rounds', roundId)
  else {
    const open = db.find('rounds', (r) => r.status === 'open' && evaluations.some((e) => e.roundId === r.id))[0]
    round = open || null
  }
  const evaluation = round ? evaluations.find((e) => e.roundId === round.id) : null
  if (!round || !evaluation || !user) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  const pa = db.get('paAgreements', evaluation.paId)
  const assignments = db.find('assignments', (a) => a.evaluationId === evaluation.id)
  let lockReason = null
  if (evaluation.status === 'completed' || round.status === 'closed') lockReason = 'completed'
  else if (evaluation.status === 'locked' || hasEvaluationStarted(assignments)) lockReason = 'started'
  else if (isPastDeadline(round.teacherDeadline)) lockReason = 'deadline'
  return { round, evaluation, pa, assignments, lockReason }
}

/** แบบประเมินเลื่อนขั้นของรอบ · PA1 ยังไม่ส่ง → evaluation เป็น null */
export const getSalary = withLatency((userId, roundId) => {
  const db = getMockDb()
  const { round, evaluation, pa, lockReason } = salaryContext(db, userId, roundId)
  const paReady = pa?.status === 'submitted'
  return {
    round: { ...round, label: roundLabel(round) },
    evaluation: paReady ? evaluation : null,
    pa: paReady ? pa : null,
    c3Items: pa ? c3ItemsOf(pa) : [],
    c2Item: pa ? assignedItemOf(pa) : null,
    levelDescriptions: { 4: [...LEVEL_DESCRIPTIONS_4], 5: [...LEVEL_DESCRIPTIONS_C2] },
    editable: paReady && !lockReason,
    lockReason,
  }
})

function salaryById(db, evaluationId) {
  const evaluation = db.get('salaryEvaluations', evaluationId)
  if (!evaluation) throw new ApiError('NOT_FOUND', 'ไม่พบแบบประเมินนี้')
  return salaryContext(db, evaluation.userId, evaluation.roundId)
}

function assertEditable({ pa, lockReason }) {
  if (pa?.status !== 'submitted') throw new ApiError('FORBIDDEN', 'ต้องส่ง PA1 ก่อน')
  if (lockReason === 'started') throw new ApiError('CONFLICT', 'ล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน')
  if (lockReason) throw new ApiError('FORBIDDEN', 'แก้ไขไม่ได้แล้ว')
}

export const saveSalary = withLatency((evaluationId, patch) => {
  const db = getMockDb()
  const ctx = salaryById(db, evaluationId)
  assertEditable(ctx)
  return db.update('salaryEvaluations', evaluationId, { self: patch.self ?? ctx.evaluation.self })
})

/** ส่งแบบเลื่อนขั้นให้ผู้ประเมิน · ส่งแล้วคืนค่าเดิม */
export const submitSalary = withLatency((evaluationId) => {
  const db = getMockDb()
  const ctx = salaryById(db, evaluationId)
  if (ctx.evaluation.status === 'submitted') return ctx.evaluation
  assertEditable(ctx)
  const rated = ratedCount(ctx.pa, ctx.evaluation.self)
  const missing = { c1: rated.c1Total - rated.c1, c2: rated.c2Total - rated.c2, c3: rated.c3Total - rated.c3 }
  if (missing.c1 || missing.c2 || missing.c3) throw new ApiError('VALIDATION', 'ยังประเมินตนเองไม่ครบ', { missing })
  const saved = db.update('salaryEvaluations', evaluationId, { status: 'submitted', submittedAt: new Date().toISOString() })
  for (const a of ctx.assignments) pushNotification(a.evaluatorId, `มีครูส่งแบบประเมินเลื่อนขั้นรอบ ${roundLabel(ctx.round)} รอให้คะแนน`, '/evaluate')
  return saved
})

// ---------- บทสรุปและการแชร์ ----------
const newToken = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

function shareFor(db, userId, roundId) {
  const existing = db.find('shares', (s) => s.userId === userId && s.roundId === roundId && !s.revoked)[0]
  if (existing) return existing
  const token = newToken()
  return db.insert('shares', { id: token, token, userId, roundId, visibility: 'private', showEvidenceFiles: false, expiresAt: null, revoked: false })
}

function itemCommentsOf(db, pa, assignments) {
  const c3Items = c3ItemsOf(pa)
  const labelOf = (part, id) => {
    if (part === 'c2') return `องค์ 2 ${pa.indicators.find((i) => i.id === id)?.title || ''}`.trim()
    if (part === 'c3') return `องค์ 3 ข้อ ${c3Items.find((c) => c.id === id)?.order ?? ''}`
    const ind = pa.indicators.find((i) => i.id === id)
    if (!ind) return ''
    return ind.part === 'challenge' ? `ประเด็นท้าทาย · ${ind.title}` : `ตัวชี้วัด ${ind.code} ${ind.title}`
  }
  const order = (part, id) => (part === 'c1' ? pa.indicators.findIndex((i) => i.id === id) : part === 'c2' ? 1000 : 2000 + (c3Items.find((c) => c.id === id)?.order ?? 0))
  const out = []
  // ไม่ระบุว่ามาจากกรรมการคนไหน (อาจารย์ 18 ธ.ค.) · เรียงตามข้อ แล้วตามข้อความ
  assignments.forEach((a) => {
    const push = (part, id, v) => {
      const text = String(v?.comment || '').trim()
      if (text) out.push({ itemLabel: labelOf(part, id), text, sort: order(part, id) })
    }
    for (const [id, v] of Object.entries(a.scores?.c1 || {})) push('c1', id, v)
    for (const [id, v] of Object.entries(a.scores?.c2 || {})) push('c2', id, v)
    for (const [id, v] of Object.entries(a.scores?.c3 || {})) push('c3', id, v)
  })
  return out.sort((x, y) => x.sort - y.sort || x.text.localeCompare(y.text, 'th')).map(({ sort, ...c }) => c)
}

/** ผลของรอบ: ตนเอง / ค่าเฉลี่ยผู้ประเมิน / ความเห็น / การแชร์ */
export const getSummary = withLatency((userId, roundId) => {
  const db = getMockDb()
  const evaluations = db.find('salaryEvaluations', (e) => e.userId === userId)
  const rounds = db.all('rounds').filter((r) => evaluations.some((e) => e.roundId === r.id)).sort((a, b) => b.fiscalYear * 10 + b.number - (a.fiscalYear * 10 + a.number))
  if (!rounds.length) throw new ApiError('NOT_FOUND', 'ยังไม่มีรอบประเมิน')
  let round = roundId ? rounds.find((r) => r.id === roundId) : null
  if (roundId && !round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  if (!round) round = rounds.find((r) => evaluations.find((e) => e.roundId === r.id)?.status === 'completed') || rounds[0]
  const evaluation = evaluations.find((e) => e.roundId === round.id)
  const pa = db.get('paAgreements', evaluation.paId)
  const assignments = sortByRole(db.find('assignments', (a) => a.evaluationId === evaluation.id))
  const confirmedAll = evaluation.status === 'completed' && assignments.length > 0 && assignments.every((a) => a.status === 'confirmed')
  const final = confirmedAll ? finalScoresOf(db, evaluation) : null
  const paSubmitted = pa?.status === 'submitted'
  return {
    rounds: rounds.map((r) => ({ id: r.id, label: roundLabel(r) })),
    roundId: round.id,
    roundLabel: roundLabel(round),
    fiscalYear: round.fiscalYear,
    status: evaluation.status,
    self: paSubmitted ? scoresOf(pa, evaluation.self) : null,
    evaluators: final ? { average: final, count: final.evaluatorCount, confirmedAll } : null,
    grade: final ? gradeOf(final.total) : null,
    // บอกลำดับผู้ประเมิน + ชื่อ (ค่าตั้งต้น L5.1, L5.2)
    comments: confirmedAll
      ? assignments.map((a) => ({ text: String(a.summaryComment || '').trim() })).filter((c) => c.text).sort((x, y) => x.text.localeCompare(y.text, 'th'))
      : [],
    // ความเห็นรายข้อ ครูเห็นหลังผู้ประเมินยืนยันครบ (สเปก 7.3)
    itemComments: confirmedAll && pa ? itemCommentsOf(db, pa, assignments) : [],
    share: shareFor(db, userId, round.id),
  }
})

const SHARE_FIELDS = ['visibility', 'showEvidenceFiles', 'expiresAt']

export const updateShare = withLatency((userId, roundId, patch) => {
  const db = getMockDb()
  const share = shareFor(db, userId, roundId)
  const clean = Object.fromEntries(Object.entries(patch || {}).filter(([k]) => SHARE_FIELDS.includes(k)))
  if (clean.visibility && !['private', 'evaluators', 'public'].includes(clean.visibility)) throw new ApiError('VALIDATION', 'ตัวเลือกการแชร์ไม่ถูกต้อง')
  return db.update('shares', share.id, clean)
})

/** สร้างลิงก์ใหม่ ลิงก์เดิมใช้ไม่ได้ทันที */
export const regenerateShare = withLatency((userId, roundId) => {
  const db = getMockDb()
  const old = shareFor(db, userId, roundId)
  db.update('shares', old.id, { revoked: true })
  const token = newToken()
  return db.insert('shares', { ...old, id: token, token, revoked: false })
})

// ---------- เอกสารสำหรับยื่นประเมิน (PA1 + แบบประเมินตนเอง) ----------
/** ข้อมูลสำหรับพิมพ์ PA1 และแบบประเมินตนเองของรอบ · self = null ถ้ายังไม่ส่ง PA1 หรือรอบนี้ไม่มีแบบประเมิน */
export const getDocuments = withLatency((userId, { roundId, fiscalYear } = {}) => {
  const db = getMockDb()
  const user = db.get('users', userId)
  if (!user) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ใช้')
  let round = null
  if (roundId) {
    round = db.get('rounds', roundId)
    if (!round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  }
  const { pa, signerName } = paContext(db, userId, round ? round.fiscalYear : fiscalYear)
  const evaluations = db.find('salaryEvaluations', (e) => e.userId === userId && e.paId === pa.id)
  if (!round) {
    const candidates = db.find('rounds', (r) => r.fiscalYear === pa.fiscalYear && evaluations.some((e) => e.roundId === r.id)).sort((a, b) => b.number - a.number)
    round = candidates.find((r) => r.status === 'open') || candidates[0] || null
  }
  const evaluation = round ? evaluations.find((e) => e.roundId === round.id) || null : null
  const dept = db.get('departments', user.departmentId)
  return {
    college: COLLEGE_NAME,
    teacher: { name: user.name, standingLabel: STANDING_LABELS[pa.standing || user.standing] || '', departmentName: dept?.name || '' },
    pa,
    signerName,
    round: round ? { id: round.id, label: roundLabel(round), fiscalYear: round.fiscalYear, number: round.number } : null,
    self: pa.status === 'submitted' && evaluation ? { evaluation, c3Items: c3ItemsOf(pa) } : null,
  }
})
