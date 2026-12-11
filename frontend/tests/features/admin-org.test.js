import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const open = () => mountPage({ route: '/admin/org', accountKey: 'admin', twoFactor: true })

test('changing a department head updates the table and logs the event first', async () => {
  const { wrapper, db } = await open()
  await flushPromises()
  await wrapper.find('select[data-test=head-d-acc]').setValue('u-t02')
  await flushPromises()
  expect(db.get('departments', 'd-acc').headUserId).toBe('u-t02')
  expect(db.get('users', 'u-t02').roles).toContain('evaluator')
  const first = wrapper.findAll('[data-test=audit] tbody tr')[0].text()
  expect(first).toContain('ครูสมมติ ข.')
  expect(first).toContain('หัวหน้าแผนก')
})

test('one person cannot hold two executive positions', async () => {
  const { wrapper, db } = await open()
  await flushPromises()
  await wrapper.find('select[data-test=leader-deputy_academic]').setValue('u-dir')
  await flushPromises()
  expect(wrapper.text()).toContain('บุคคลนี้ดำรงตำแหน่งอื่นอยู่แล้ว')
  expect(db.get('leadership', 'deputy_academic').userId).toBe('u-dep1')
})

test('backup now updates the last backup time', async () => {
  const { wrapper } = await open()
  await flushPromises()
  const before = wrapper.find('[data-test=backup-last]').text()
  await wrapper.find('[data-test=backup-now]').trigger('click')
  await flushPromises()
  expect(wrapper.find('[data-test=backup-last]').text()).not.toBe(before)
})

test('restore needs two confirmations and the typed word', async () => {
  const { wrapper } = await open()
  await flushPromises()
  await wrapper.find('[data-test=restore]').trigger('click')
  await flushPromises()
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  const btn = () => document.body.querySelector('[data-test=restore-confirm]')
  expect(btn().disabled).toBe(true)
  const input = document.body.querySelector('input[data-test=restore-typed]')
  input.value = 'กู้คืน'
  input.dispatchEvent(new Event('input'))
  await flushPromises()
  expect(btn().disabled).toBe(false)
})

test('audit log filters by person', async () => {
  const { wrapper } = await open()
  await flushPromises()
  const all = wrapper.findAll('[data-test=audit] tbody tr').length
  await wrapper.find('select[data-test=audit-actor]').setValue('u-hr')
  await flushPromises()
  const rows = wrapper.findAll('[data-test=audit] tbody tr')
  expect(rows.length).toBeLessThan(all)
  expect(rows.every((r) => r.text().includes('เจ้าหน้าที่งานบุคลากรสมมติ'))).toBe(true)
})
