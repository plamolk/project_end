import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import { isCommitteeComplete } from '@/domain/committee'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const dialog = () => document.body.querySelector('[data-test=bulk-dialog]')
const committeeOf = (db, id) => db.find('assignments', (a) => a.evaluationId === id)
async function choose(sel, value) {
  const el = dialog().querySelector(sel)
  el.value = value
  el.dispatchEvent(new Event('change'))
  await flushPromises()
}

test('selecting two incomplete teachers and applying a set completes both', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.find('[data-test=bulk-committee]').attributes('disabled')).toBeDefined()
  await wrapper.find('select[data-test=status-filter]').setValue('committee')
  await flushPromises()
  await wrapper.find('[data-test=select-all]').trigger('click')
  await flushPromises()
  expect(wrapper.find('[data-test=bulk-committee]').text()).toContain('(2)')
  await wrapper.find('[data-test=bulk-committee]').trigger('click')
  await flushPromises()
  expect(dialog().querySelector('select[data-test=bulk-chair]').value).toBe('u-dir')
  await choose('select[data-test=bulk-secretary]', 'u-dep1')
  await choose('select[data-test=bulk-member]', 'u-dep2')
  dialog().querySelector('[data-test=bulk-apply]').click()
  await flushPromises()
  expect(document.body.querySelector('[data-test=bulk-result]').textContent).toContain('ตั้งแล้ว 2 คน · ข้าม 0 คน')
  expect(isCommitteeComplete(committeeOf(db, 'se-u-t09-2570-1'))).toBe(true)
  expect(isCommitteeComplete(committeeOf(db, 'se-u-t12-2570-1'))).toBe(true)
})

test('[Review Focus 2] self and started cases are skipped with reasons', async () => {
  const { db } = await mountPage({ route: '/login' })
  const before = committeeOf(db, 'se-u-t03-2570-1').map((a) => a.id).sort()
  const res = await api.hr.setCommittee(['se-u-t05-2570-1', 'se-u-t09-2570-1', 'se-u-t03-2570-1'], { chairId: 'u-dir', secretaryId: 'u-dep1', memberIds: ['u-t05'] })
  expect(res.applied).toEqual(['se-u-t09-2570-1'])
  expect(res.skipped).toEqual(expect.arrayContaining([
    expect.objectContaining({ evaluationId: 'se-u-t05-2570-1', reason: 'ครูอยู่ในชุดกรรมการเอง' }),
    expect.objectContaining({ evaluationId: 'se-u-t03-2570-1', reason: 'กรรมการเริ่มให้คะแนนแล้ว' }),
  ]))
  expect(res.skipped.every((x) => x.teacherName)).toBe(true)
  expect(committeeOf(db, 'se-u-t03-2570-1').map((a) => a.id).sort()).toEqual(before)
  expect(committeeOf(db, 'se-u-t09-2570-1').map((a) => [a.evaluatorId, a.role]).sort()).toEqual([['u-dep1', 'secretary'], ['u-dir', 'chair'], ['u-t05', 'member']])
})

test('an invalid set is refused and nothing changes', async () => {
  const { db } = await mountPage({ route: '/login' })
  const count = db.all('assignments').length
  await expect(api.hr.setCommittee(['se-u-t09-2570-1'], { chairId: 'u-dir', secretaryId: '', memberIds: ['u-dep2'] })).rejects.toMatchObject({ code: 'VALIDATION', message: 'ต้องมีเลขานุการ 1 คน' })
  await expect(api.hr.setCommittee(['se-u-t09-2570-1'], { chairId: 'u-dir', secretaryId: 'u-dep1', memberIds: ['u-t01'] })).rejects.toMatchObject({ code: 'VALIDATION' })
  expect(db.all('assignments')).toHaveLength(count)
})

test('bulk apply writes one audit entry', async () => {
  const { db } = await mountPage({ route: '/login' })
  const before = db.all('auditLogs').length
  await api.hr.setCommittee(['se-u-t09-2570-1', 'se-u-t12-2570-1'], { chairId: 'u-dir', secretaryId: 'u-dep1', memberIds: ['u-dep2'] })
  expect(db.all('auditLogs')).toHaveLength(before + 1)
  expect(db.all('auditLogs').at(-1)).toMatchObject({ actorId: 'u-hr', action: 'committee.bulk', detail: 'ตั้งกรรมการให้ 2 คน · ข้าม 0 คน' })
})

test('the dialog shows set errors without closing', async () => {
  const { wrapper } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  await wrapper.find('[data-test=select-row]').setValue(true)
  await wrapper.find('[data-test=bulk-committee]').trigger('click')
  await flushPromises()
  dialog().querySelector('[data-test=bulk-apply]').click()
  await flushPromises()
  expect(dialog().querySelector('[data-test=bulk-error]').textContent).toBe('ต้องมีเลขานุการ 1 คน')
})
