import { test, expect } from 'vitest'
import { ROLE_ORDER, committeeProblem, isCommitteeComplete, sortByRole } from '@/domain/committee'
import { COMMITTEE_ROLE_LABELS } from '@/constants/labels'

const full = [
  { userId: 'u-1', role: 'chair' },
  { userId: 'u-2', role: 'secretary' },
  { userId: 'u-3', role: 'member' },
  { userId: 'u-4', role: 'member' },
]

test('roles and labels', () => {
  expect(ROLE_ORDER).toEqual(['chair', 'secretary', 'member'])
  expect(COMMITTEE_ROLE_LABELS).toEqual({ chair: 'ประธาน', secretary: 'เลขานุการ', member: 'กรรมการ' })
})

test('committeeProblem checks chair, secretary, members and duplicates in that order', () => {
  expect(committeeProblem([])).toBe('ต้องมีประธาน 1 คน')
  expect(committeeProblem([...full, { userId: 'u-5', role: 'chair' }])).toBe('ต้องมีประธาน 1 คน')
  expect(committeeProblem(full.filter((m) => m.role !== 'secretary'))).toBe('ต้องมีเลขานุการ 1 คน')
  expect(committeeProblem(full.filter((m) => m.role !== 'member'))).toBe('ต้องมีกรรมการอย่างน้อย 1 คน')
  expect(committeeProblem([...full, { userId: 'u-1', role: 'member' }])).toBe('คนเดียวมีได้บทบาทเดียวในกรรมการชุดนี้')
  expect(committeeProblem(full)).toBe('')
})

test('isCommitteeComplete needs one chair, one secretary and at least one member', () => {
  expect(isCommitteeComplete(full)).toBe(true)
  expect(isCommitteeComplete(full.slice(0, 3))).toBe(true)
  expect(isCommitteeComplete(full.filter((m) => m.role !== 'chair'))).toBe(false)
  expect(isCommitteeComplete(full.filter((m) => m.role !== 'secretary'))).toBe(false)
  expect(isCommitteeComplete(full.filter((m) => m.role !== 'member'))).toBe(false)
  expect(isCommitteeComplete([...full, { role: 'chair' }])).toBe(false)
})

test('sortByRole orders chair, secretary, member and keeps order within a role', () => {
  const list = [{ role: 'member', n: 1 }, { role: 'chair' }, { role: 'member', n: 2 }, { role: 'secretary' }]
  expect(sortByRole(list).map((x) => x.role + (x.n || ''))).toEqual(['chair', 'secretary', 'member1', 'member2'])
  expect(list[0].role).toBe('member')
})
