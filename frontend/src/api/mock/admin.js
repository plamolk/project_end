// api โหมดข้อมูลสมมติ · แอดมิน: ผู้ใช้และบทบาท
import { withLatency } from './latency'
import { getMockDb } from './store'
import { ApiError } from '../errors'
import { averageScores } from '@/domain/scoring'
import { scoresOf } from '@/domain/score-sheet'
import { scoredItemsOf, groupOfItem, maxOfItem } from '@/domain/groups'
import { gradeOf } from '@/domain/grade'
import { POSITION_LABELS } from '@/constants/labels'
import { usernameFromEmail } from '@/mocks/seed/credentials'

const ROLES = ['admin', 'hr', 'teacher', 'evaluator']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** บัญชีใหม่ยังไม่มีรหัสผ่าน · งานบุคลากร/แอดมินออกรหัสชั่วคราวจากหน้ารีเซ็ต */
function addCredentials(db, user) {
  const base = usernameFromEmail(user.email) || user.id
  let username = base
  for (let n = 2; db.find('credentials', (c) => c.username === username).length; n += 1) username = `${base}-${n}`
  db.insert('credentials', { id: user.id, username, salt: null, hash: null, mustChangePassword: true, twoFactorEnabled: false, secret: null, pendingSecret: null, backupCodeHashes: [], failedCount: 0, lockedUntil: null })
}

export function audit(db, action, detail, actorId = 'u-admin') {
  db.insert('auditLogs', { id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), actorId, action, detail })
}

function positionsOf(db, userId) {
  const list = db.find('leadership', (l) => l.userId === userId).map((l) => l.position)
  if (db.find('departments', (d) => d.headUserId === userId).length) list.push('department_head')
  return list
}

/** รายชื่อผู้ใช้ทั้งหมดพร้อมตัวกรอง · total = จำนวนบัญชีทั้งหมดในระบบ */
export const listUsers = withLatency(({ q = '', type = '', departmentId = '', role = '', status = '' } = {}) => {
  const db = getMockDb()
  const all = db.all('users')
  const departments = db.all('departments')
  const query = q.trim().toLowerCase()
  const rows = all
    .filter((u) => !query || u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query))
    .filter((u) => (!type || u.type === type) && (!departmentId || u.departmentId === departmentId) && (!role || u.roles.includes(role)) && (!status || u.status === status))
    .map((u) => ({ ...u, departmentName: departments.find((d) => d.id === u.departmentId)?.name || '', positions: positionsOf(db, u.id) }))
  return { total: all.length, rows }
})

export const saveUser = withLatency((user) => {
  const db = getMockDb()
  const name = String(user.name || '').trim()
  const email = String(user.email || '').trim().toLowerCase()
  if (!name) throw new ApiError('VALIDATION', 'กรอกชื่อ-สกุล')
  if (!EMAIL_RE.test(email)) throw new ApiError('VALIDATION', 'อีเมลไม่ถูกต้อง')
  if (db.find('users', (u) => u.email.toLowerCase() === email && u.id !== user.id).length) throw new ApiError('VALIDATION', 'อีเมลนี้มีในระบบแล้ว')
  const roles = (user.roles || []).filter((r) => ROLES.includes(r))
  if (!roles.length) throw new ApiError('VALIDATION', 'เลือกบทบาทอย่างน้อย 1 อย่าง')
  const external = user.type === 'external'
  if (external && roles.some((r) => r !== 'evaluator')) throw new ApiError('VALIDATION', 'บุคคลภายนอกมีได้เฉพาะบทบาทผู้ประเมิน')
  if (roles.includes('teacher') && !user.standing) throw new ApiError('VALIDATION', 'เลือกวิทยฐานะของครู')
  const fields = {
    name, email, type: external ? 'external' : 'internal', roles,
    departmentId: external ? null : user.departmentId || null,
    standing: roles.includes('teacher') ? user.standing : null,
    org: external ? String(user.org || '').trim() || null : null,
  }
  if (user.id && db.get('users', user.id)) {
    const saved = db.update('users', user.id, fields)
    audit(db, 'user.update', `แก้ไขบัญชี ${saved.name}`)
    return saved
  }
  const saved = db.insert('users', { id: `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, phone: '', avatarUrl: '', signatureUrl: '', status: 'never_logged_in', ...fields })
  addCredentials(db, saved)
  audit(db, 'user.create', `เพิ่มบัญชี ${saved.name}`)
  return saved
})

/** ปิดบัญชีแทนการลบ เพื่อเก็บผลย้อนหลัง */
export const disableUser = withLatency((id) => {
  const db = getMockDb()
  const user = db.get('users', id)
  if (!user) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ใช้')
  if (user.roles.includes('admin') && db.find('users', (u) => u.roles.includes('admin') && u.status !== 'disabled').length <= 1) throw new ApiError('VALIDATION', 'ต้องมีแอดมินที่ใช้งานได้อย่างน้อย 1 คน')
  const saved = db.update('users', id, { status: 'disabled' })
  audit(db, 'user.disable', `ปิดบัญชี ${saved.name}`)
  return saved
})

export const enableUser = withLatency((id) => {
  const db = getMockDb()
  const saved = db.update('users', id, { status: 'active' })
  if (!saved) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ใช้')
  audit(db, 'user.enable', `เปิดบัญชี ${saved.name}`)
  return saved
})

/** ตัวอย่างการนำเข้า · โหมดข้อมูลสมมติไม่อ่านไฟล์จริง คืนข้อมูลตัวอย่าง 5 แถว (ผิด 1 แถว) */
export const previewImport = withLatency((file) => {
  if (!file) throw new ApiError('VALIDATION', 'เลือกไฟล์ก่อน')
  const db = getMockDb()
  const sample = [
    { name: 'ครูสมมติ นำเข้า 1', email: 'import01@example.ac.th', departmentId: 'd-acc', standing: 'none', roles: ['teacher'] },
    { name: 'ครูสมมติ นำเข้า 2', email: 'import02@example.ac.th', departmentId: 'd-mkt', standing: 'professional', roles: ['teacher'] },
    { name: 'ครูสมมติ นำเข้า 3', email: 'teacher01@example.ac.th', departmentId: 'd-it', standing: 'none', roles: ['teacher'] },
    { name: 'ครูสมมติ นำเข้า 4', email: 'import04@example.ac.th', departmentId: 'd-fin', standing: 'professional', roles: ['teacher'] },
    { name: 'เจ้าหน้าที่สมมติ นำเข้า 5', email: 'import05@example.ac.th', departmentId: null, standing: null, roles: ['hr'] },
  ]
  const departments = db.all('departments')
  const emails = new Set(db.all('users').map((u) => u.email.toLowerCase()))
  return {
    fileName: file.name,
    rows: sample.map((r) => ({ ...r, department: departments.find((d) => d.id === r.departmentId)?.name || '', error: emails.has(r.email) ? 'อีเมลนี้มีในระบบแล้ว' : null })),
  }
})

export const confirmImport = withLatency((rows) => {
  const db = getMockDb()
  let added = 0
  for (const r of rows || []) {
    if (r.error) continue
    if (db.find('users', (u) => u.email.toLowerCase() === r.email.toLowerCase()).length) continue
    const created = db.insert('users', { id: `u-imp-${Date.now().toString(36)}${added}`, name: r.name, email: r.email, roles: r.roles, departmentId: r.departmentId, standing: r.standing, type: 'internal', org: null, phone: '', avatarUrl: '', signatureUrl: '', status: 'never_logged_in' })
    addCredentials(db, created)
    added += 1
  }
  audit(db, 'user.import', `นำเข้าบัญชี ${added} รายการ`)
  return { added }
})

// ---------- แก้ไขคะแนน (บังคับเหตุผล มีประวัติ ไม่แจ้งเตือนคนที่ถูกแก้: ค่าตั้งต้น Q17) ----------
const roundLabel = (r) => `${r.fiscalYear} รอบ ${r.number}`
const CAPACITY_ORDER = ['director', 'deputy_academic', 'deputy_planning', 'deputy_resources', 'deputy_student_affairs', 'department_head', 'external', 'added']

function itemsOf(db, pa) {
  const label = (i, component) => {
    if (component === 2) return `องค์ 2 · ${i.title}`
    if (component === 3) return `องค์ 3 · ข้อ ${i.order ?? i.code} ${String(i.title || '').slice(0, 40)}`.trim()
    return i.part === 'challenge' ? `องค์ 1 · ประเด็นท้าทาย · ${i.title}` : `องค์ 1 · ${i.code} ${i.title}`
  }
  const rows = scoredItemsOf(pa).map((i) => {
    const component = groupOfItem(pa, i)?.component || 1
    return { ref: `c${component}:${i.id}`, label: label(i, component), max: maxOfItem(pa, i), yesNo: groupOfItem(pa, i)?.type === 'yes_no', component, order: i.order ?? 0 }
  })
  return [1, 2, 3].flatMap((c) => rows.filter((r) => r.component === c).sort((a, b) => (c === 3 ? a.order - b.order : 0))).map(({ component, order, ...r }) => r)
}

function levelAt(scores, itemRef) {
  const [part, ...rest] = itemRef.split(':')
  return scores[part]?.[rest.join(':')]?.level ?? null
}
function withLevel(scores, itemRef, value) {
  const s = JSON.parse(JSON.stringify(scores))
  const [part, ...rest] = itemRef.split(':')
  const id = rest.join(':')
  s[part] = { ...(s[part] || {}), [id]: { ...(s[part]?.[id] || {}), level: value } }
  return s
}

function boardContext(db, assignmentId) {
  const a = db.get('assignments', assignmentId)
  if (!a) throw new ApiError('NOT_FOUND', 'ไม่พบผู้ประเมินคนนี้ในเคส')
  const ev = db.get('salaryEvaluations', a.evaluationId)
  const pa = db.get('paAgreements', ev.paId)
  return { a, ev, pa }
}

function finalOf(db, ev, pa, override = null) {
  const confirmed = db.find('assignments', (x) => x.evaluationId === ev.id && x.status === 'confirmed')
  if (!confirmed.length) return null
  return averageScores(confirmed.map((x) => scoresOf(pa, override && x.id === override.id ? override.scores : x.scores)))
}

/** ตารางคะแนนรายผู้ประเมินของครู 1 คนใน 1 รอบ (ไม่ระบุ = รอบล่าสุดที่มีผล และครูคนแรก) */
export const getScoreBoard = withLatency((roundId, teacherId) => {
  const db = getMockDb()
  const rounds = db.all('rounds').sort((a, b) => b.fiscalYear * 10 + b.number - (a.fiscalYear * 10 + a.number))
  const withResults = new Set(db.find('assignments', (a) => a.status === 'confirmed').map((a) => db.get('salaryEvaluations', a.evaluationId)?.roundId))
  const round = (roundId && rounds.find((r) => r.id === roundId)) || rounds.find((r) => withResults.has(r.id)) || rounds[0]
  if (!round) throw new ApiError('NOT_FOUND', 'ไม่พบรอบประเมินนี้')
  const evaluations = db.find('salaryEvaluations', (e) => e.roundId === round.id)
  const teachers = evaluations.map((e) => db.get('users', e.userId)).map((u) => ({ id: u.id, name: u.name })).sort((a, b) => a.name.localeCompare(b.name, 'th'))
  const ev = evaluations.find((e) => e.userId === teacherId) || evaluations.find((e) => e.userId === teachers[0]?.id)
  const base = { rounds: rounds.map((r) => ({ id: r.id, label: roundLabel(r) })), roundId: round.id, roundLabel: roundLabel(round), teachers }
  if (!ev) return { ...base, teacherId: null, rows: [], average: null, grade: null, items: [] }
  const pa = db.get('paAgreements', ev.paId)
  const rows = db.find('assignments', (a) => a.evaluationId === ev.id)
    .sort((a, b) => CAPACITY_ORDER.indexOf(a.capacity) - CAPACITY_ORDER.indexOf(b.capacity))
    .map((a) => ({ assignmentId: a.id, evaluatorName: db.get('users', a.evaluatorId)?.name || '', capacity: a.capacity, status: a.status, scores: scoresOf(pa, a.scores), levels: a.scores }))
  const average = finalOf(db, ev, pa)
  return { ...base, teacherId: ev.userId, evaluationId: ev.id, rows, average, grade: average ? gradeOf(average.total) : null, items: itemsOf(db, pa) }
})

function validateEdit(db, { assignmentId, itemRef, newValue }) {
  const { a, ev, pa } = boardContext(db, assignmentId)
  const item = itemsOf(db, pa).find((i) => i.ref === itemRef)
  if (!item) throw new ApiError('VALIDATION', 'เลือกรายการที่จะแก้')
  const v = Number(newValue)
  const min = item.yesNo ? 0 : 1
  if (!Number.isInteger(v) || v < min || v > item.max) throw new ApiError('VALIDATION', item.yesNo ? 'เลือก มี หรือ ไม่มี' : `ระดับต้องอยู่ระหว่าง 1–${item.max}`)
  return { a, ev, pa, item, v }
}

/** ผลกระทบก่อนบันทึก: รวมของผู้ประเมินคนนี้ / คะแนนสุดท้าย / ระดับ */
export const previewScoreEdit = withLatency((input) => {
  const db = getMockDb()
  const { a, ev, pa, v } = validateEdit(db, input)
  const next = withLevel(a.scores, input.itemRef, v)
  const before = finalOf(db, ev, pa)
  const after = finalOf(db, ev, pa, { id: a.id, scores: next })
  return {
    oldValue: levelAt(a.scores, input.itemRef),
    evaluatorTotal: { before: scoresOf(pa, a.scores).total, after: scoresOf(pa, next).total },
    finalTotal: { before: before?.total ?? null, after: after?.total ?? null },
    grade: { before: before ? gradeOf(before.total).label : null, after: after ? gradeOf(after.total).label : null },
  }
})

export const saveScoreEdit = withLatency((input) => {
  const db = getMockDb()
  const reason = String(input.reason || '').trim()
  if (!reason) throw new ApiError('VALIDATION', 'กรอกเหตุผลก่อนบันทึก')
  const { a, ev, v } = validateEdit(db, input)
  const oldValue = levelAt(a.scores, input.itemRef)
  if (oldValue === v) throw new ApiError('VALIDATION', 'คะแนนใหม่เท่ากับคะแนนเดิม')
  db.update('assignments', a.id, { scores: withLevel(a.scores, input.itemRef, v) })
  const log = db.insert('scoreEditLogs', { id: `log-${Date.now().toString(36)}`, at: new Date().toISOString(), adminId: 'u-admin', evaluationId: ev.id, assignmentId: a.id, itemRef: input.itemRef, oldValue, newValue: v, reason })
  audit(db, 'score.edit', `แก้คะแนน ${db.get('users', ev.userId)?.name} ${input.itemRef} ${oldValue} → ${v}`)
  return log
})

/** ประวัติการแก้คะแนน ใหม่สุดก่อน */
export const listScoreEdits = withLatency(({ roundId } = {}) => {
  const db = getMockDb()
  return db.all('scoreEditLogs')
    .map((l) => {
      const ev = db.get('salaryEvaluations', l.evaluationId)
      const round = ev ? db.get('rounds', ev.roundId) : null
      if (roundId && ev?.roundId !== roundId) return null
      const a = db.get('assignments', l.assignmentId)
      const pa = ev ? db.get('paAgreements', ev.paId) : null
      const item = pa ? itemsOf(db, pa).find((i) => i.ref === l.itemRef) : null
      return {
        ...l,
        adminName: db.get('users', l.adminId)?.name || '',
        teacherName: ev ? db.get('users', ev.userId)?.name || '' : '',
        roundLabel: round ? roundLabel(round) : '',
        evaluatorName: a ? db.get('users', a.evaluatorId)?.name || '' : '',
        itemLabel: item?.label || l.itemRef,
      }
    })
    .filter(Boolean)
    .sort((x, y) => y.at.localeCompare(x.at))
})

// ---------- แผนก ผู้บริหาร สำรองข้อมูล ประวัติการใช้งาน ----------

function ensureEvaluatorRole(db, userId) {
  const u = db.get('users', userId)
  if (u && !u.roles.includes('evaluator')) {
    db.update('users', userId, { roles: [...u.roles, 'evaluator'] })
    audit(db, 'role.add', `เพิ่มบทบาท "ผู้ประเมิน" ให้${u.name} (ตามตำแหน่ง)`)
  }
}

export const getOrg = withLatency(() => {
  const db = getMockDb()
  const users = db.all('users')
  const teachers = users.filter((u) => u.roles.includes('teacher') && u.status !== 'disabled')
  return {
    departments: db.all('departments').map((d) => ({ ...d, headName: users.find((u) => u.id === d.headUserId)?.name || '', teacherCount: teachers.filter((t) => t.departmentId === d.id).length, members: teachers.filter((t) => t.departmentId === d.id).map((t) => ({ id: t.id, name: t.name })) })),
    unassignedTeachers: teachers.filter((t) => !t.departmentId).length,
    leadership: db.all('leadership').map((l) => ({ ...l, userName: users.find((u) => u.id === l.userId)?.name || '' })),
    candidates: users.filter((u) => u.type === 'internal' && u.status !== 'disabled').map((u) => ({ id: u.id, name: u.name })),
    backup: db.get('backups', 'backup') || { lastAt: null, auto: true },
  }
})

export const saveDepartment = withLatency((dept) => {
  const db = getMockDb()
  const name = String(dept.name || '').trim()
  if (!name) throw new ApiError('VALIDATION', 'กรอกชื่อแผนก')
  if (db.find('departments', (d) => d.name === name && d.id !== dept.id).length) throw new ApiError('VALIDATION', 'มีแผนกชื่อนี้แล้ว')
  if (dept.headUserId) {
    const head = db.get('users', dept.headUserId)
    if (!head || head.status === 'disabled') throw new ApiError('VALIDATION', 'ไม่พบบุคคลนี้')
    if (dept.id && head.departmentId !== dept.id) throw new ApiError('VALIDATION', 'หัวหน้าแผนกต้องเป็นครูในแผนกนั้น')
  }
  if (dept.id && db.get('departments', dept.id)) {
    const before = db.get('departments', dept.id)
    const saved = db.update('departments', dept.id, { name, headUserId: dept.headUserId || null })
    if (before.headUserId !== saved.headUserId) {
      if (saved.headUserId) ensureEvaluatorRole(db, saved.headUserId)
      audit(db, 'department.head', `ตั้ง${db.get('users', saved.headUserId)?.name || 'ไม่มีผู้'}เป็นหัวหน้าแผนก${saved.name}`)
    }
    if (before.name !== saved.name) audit(db, 'department.rename', `เปลี่ยนชื่อแผนก ${before.name} เป็น ${saved.name}`)
    return saved
  }
  const saved = db.insert('departments', { id: `d-${Date.now().toString(36)}`, name, headUserId: null })
  audit(db, 'department.create', `เพิ่มแผนก${saved.name}`)
  return saved
})

export const saveLeadership = withLatency((position, userId) => {
  const db = getMockDb()
  const slot = db.get('leadership', position)
  if (!slot) throw new ApiError('NOT_FOUND', 'ไม่พบตำแหน่งนี้')
  if (userId && db.find('leadership', (l) => l.userId === userId && l.id !== position).length) throw new ApiError('VALIDATION', 'บุคคลนี้ดำรงตำแหน่งอื่นอยู่แล้ว')
  const saved = db.update('leadership', position, { userId: userId || null })
  if (userId) ensureEvaluatorRole(db, userId)
  audit(db, 'leadership.set', `ตั้ง${db.get('users', userId)?.name || 'ว่าง'}ในตำแหน่ง${POSITION_LABELS[position] || position}`)
  return saved
})

export const runBackup = withLatency(() => {
  const db = getMockDb()
  const lastAt = new Date().toISOString()
  if (db.get('backups', 'backup')) db.update('backups', 'backup', { lastAt })
  else db.insert('backups', { id: 'backup', lastAt, auto: true })
  audit(db, 'backup.run', 'สำรองข้อมูลด้วยมือ')
  return { lastAt }
})

/** โหมดข้อมูลสมมติไม่กู้คืนจริง บันทึกเหตุการณ์อย่างเดียว */
export const restoreBackup = withLatency(({ source = 'latest', fileName = '' } = {}) => {
  const db = getMockDb()
  if (source === 'file') {
    if (!/\.(zip|sql|sql\.gz)$/i.test(fileName)) throw new ApiError('VALIDATION', 'ไฟล์สำรองต้องเป็น .zip, .sql หรือ .sql.gz')
    audit(db, 'backup.restore', `สั่งกู้คืนข้อมูลจากไฟล์ ${fileName} (ตัวอย่าง)`)
  } else {
    audit(db, 'backup.restore', 'สั่งกู้คืนข้อมูลจากสำรองล่าสุด (ตัวอย่าง)')
  }
  return { restored: false }
})

export const listAudit = withLatency(({ actorId = '', from = '', to = '' } = {}) => {
  const db = getMockDb()
  // เวลาเท่ากัน (เกิดในคำสั่งเดียว) ให้รายการที่บันทึกทีหลังขึ้นก่อน
  return db.all('auditLogs')
    .map((l, i) => ({ ...l, i }))
    .filter((l) => (!actorId || l.actorId === actorId) && (!from || l.at.slice(0, 10) >= from) && (!to || l.at.slice(0, 10) <= to))
    .sort((a, b) => b.at.localeCompare(a.at) || b.i - a.i)
    .map(({ i, ...l }) => ({ ...l, actorName: db.get('users', l.actorId)?.name || l.actorId }))
})
