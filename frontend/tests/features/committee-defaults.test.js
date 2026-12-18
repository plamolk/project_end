import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import { completePa } from '../helpers/completePa'
import { isCommitteeComplete } from '@/domain/committee'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const committeeOf = (db, evaluationId) => db.find('assignments', (a) => a.evaluationId === evaluationId)

test('page shows the current director and saves a new one with an audit entry', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/committee', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.text()).toContain('ผู้อำนวยการสมมติ')
  await wrapper.find('select[data-test=director-select]').setValue('u-dep1')
  await wrapper.find('[data-test=save-defaults]').trigger('click')
  await flushPromises()
  expect(db.get('committeeDefaults', 'default').directorId).toBe('u-dep1')
  expect(db.all('auditLogs').at(-1)).toMatchObject({ actorId: 'u-hr', action: 'committee.defaults' })
})

test('admin sees the page read-only', async () => {
  const { wrapper } = await mountPage({ route: '/hr/committee', accountKey: 'admin' })
  await flushPromises()
  expect(wrapper.text()).toContain('ผู้อำนวยการสมมติ')
  expect(wrapper.find('[data-test=save-defaults]').exists()).toBe(false)
})

test('saving a teacher-only or disabled user is refused', async () => {
  const { db } = await mountPage({ route: '/login' })
  await expect(api.hr.saveCommitteeDefaults({ directorId: 'u-t01' })).rejects.toMatchObject({ code: 'VALIDATION', message: 'เลือกผู้อำนวยการจากผู้ที่เป็นกรรมการได้' })
  db.update('users', 'u-dep2', { status: 'disabled' })
  await expect(api.hr.saveCommitteeDefaults({ directorId: 'u-dep2' })).rejects.toMatchObject({ message: 'เลือกผู้อำนวยการจากผู้ที่เป็นกรรมการได้' })
  const d = await api.hr.getCommitteeDefaults()
  expect(d.candidates.map((c) => c.id)).not.toContain('u-dep2')
  expect(d.candidates.map((c) => c.id)).toContain('u-ext')
})

test('opening a round without a director is refused and creates nothing', async () => {
  const { db } = await mountPage({ route: '/login' })
  db.update('committeeDefaults', 'default', { directorId: null })
  await api.hr.closeRound('2570-1')
  await expect(api.hr.openRound({ fiscalYear: 2570, number: 2, teacherDeadline: '2027-09-30', evaluatorDeadline: '2027-10-15', standings: ['none'] }))
    .rejects.toMatchObject({ code: 'VALIDATION', message: 'ตั้งผู้อำนวยการในค่าเริ่มต้นกรรมการก่อนเปิดรอบ' })
  expect(db.get('rounds', '2570-2')).toBeFalsy()
})

test('round 2 copies round-1 committee with roles, blank scores', async () => {
  const { db } = await mountPage({ route: '/login' })
  await api.hr.closeRound('2570-1')
  await api.hr.openRound({ fiscalYear: 2570, number: 2, teacherDeadline: '2027-09-30', evaluatorDeadline: '2027-10-15', standings: ['none', 'professional', 'senior_professional', 'expert', 'senior_expert'] })
  const r1 = committeeOf(db, 'se-u-t04-2570-1').map((a) => [a.evaluatorId, a.role]).sort()
  const r2 = committeeOf(db, 'se-u-t04-2570-2')
  expect(r2.map((a) => [a.evaluatorId, a.role]).sort()).toEqual(r1)
  expect(r2.every((a) => a.status === 'pending' && !a.summaryComment && !a.signatureUrl && Object.keys(a.scores.c1).length === 0)).toBe(true)
})

test('[Review Focus 1] a disabled round-1 member is skipped in round 2', async () => {
  const { db } = await mountPage({ route: '/login' })
  db.update('users', 'u-dep1', { status: 'disabled' })
  await api.hr.closeRound('2570-1')
  await api.hr.openRound({ fiscalYear: 2570, number: 2, teacherDeadline: '2027-09-30', evaluatorDeadline: '2027-10-15', standings: ['none', 'professional', 'senior_professional', 'expert', 'senior_expert'] })
  const r2 = committeeOf(db, 'se-u-t04-2570-2')
  expect(r2.map((a) => a.evaluatorId)).not.toContain('u-dep1')
  expect(isCommitteeComplete(r2)).toBe(false)
})

test('round 1 of a new year gets only the director as chair', async () => {
  const { db } = await mountPage({ route: '/login' })
  await api.hr.closeRound('2570-1')
  await api.hr.openRound({ fiscalYear: 2571, number: 1, teacherDeadline: '2027-03-31', evaluatorDeadline: '2027-04-15', standings: ['professional'] })
  const evs = db.find('salaryEvaluations', (e) => e.roundId === '2571-1')
  expect(evs.length).toBeGreaterThan(0)
  for (const ev of evs) expect(committeeOf(db, ev.id).map((a) => [a.evaluatorId, a.role])).toEqual([['u-dir', 'chair']])
})

test('[Review Focus 5] changing the director keeps submitted PA1 approver and open-round chairs', async () => {
  const { db } = await mountPage({ route: '/login' })
  completePa(db, 'pa-u-t01-2570')
  await api.teacher.submitPa('u-t01', 2570)
  await api.hr.saveCommitteeDefaults({ directorId: 'u-dep1' })
  expect((await api.teacher.getDocuments('u-t01', { fiscalYear: 2570 })).signerName).toBe('ผู้อำนวยการสมมติ')
  expect(committeeOf(db, 'se-u-t04-2570-1').find((a) => a.role === 'chair').evaluatorId).toBe('u-dir')
  expect((await api.teacher.getPa('u-t09', 2570)).signerName).toBe(db.get('users', 'u-dep1').name)
})
