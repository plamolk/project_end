// กรรมการ 3 บทบาท (README 3.3 · เอกสารออกแบบ 2026-12-18-committee-roles)
// ขั้นต่ำ: ประธาน 1 + เลขานุการ 1 + กรรมการอย่างน้อย 1 · คนเดียวมีได้บทบาทเดียวในเคสหนึ่ง

import { COMMITTEE_ROLE_LABELS } from '@/constants/labels'

export const ROLE_ORDER = Object.freeze(['chair', 'secretary', 'member'])

/** ป้ายบทบาท + บุคคลภายนอก เช่น 'กรรมการ · บุคคลภายนอก' */
export const roleText = (row) => [COMMITTEE_ROLE_LABELS[row?.role] || '', row?.external ? 'บุคคลภายนอก' : ''].filter(Boolean).join(' · ')

const countOf = (list, role) => list.filter((m) => m.role === role).length

/** ข้อความปัญหาแรกของชุดกรรมการ · '' เมื่อชุดถูกต้อง */
export function committeeProblem(members = []) {
  if (countOf(members, 'chair') !== 1) return 'ต้องมีประธาน 1 คน'
  if (countOf(members, 'secretary') !== 1) return 'ต้องมีเลขานุการ 1 คน'
  if (countOf(members, 'member') < 1) return 'ต้องมีกรรมการอย่างน้อย 1 คน'
  const ids = members.map((m) => m.userId)
  if (new Set(ids).size !== ids.length) return 'คนเดียวมีได้บทบาทเดียวในกรรมการชุดนี้'
  return ''
}

/** ครบ 3 บทบาทหรือยัง (ใช้กับ assignment ของเคส) */
export function isCommitteeComplete(list = []) {
  return countOf(list, 'chair') === 1 && countOf(list, 'secretary') === 1 && countOf(list, 'member') >= 1
}

/** สำเนาที่เรียง ประธาน → เลขานุการ → กรรมการ (คงลำดับเดิมในบทบาทเดียวกัน) */
export function sortByRole(list = []) {
  const rank = (r) => { const i = ROLE_ORDER.indexOf(r); return i < 0 ? ROLE_ORDER.length : i }
  return list.map((x, i) => [x, i]).sort((a, b) => rank(a[0].role) - rank(b[0].role) || a[1] - b[1]).map(([x]) => x)
}
