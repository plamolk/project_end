import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

test('2569-2 distribution covers all 5 grades and sums to the number of teachers', async () => {
  await mountPage({ route: '/login' })
  const s = await api.hr.getSummary('2569-2')
  expect(s.distribution.map((d) => d.label)).toEqual(['ดีเด่น', 'ดีมาก', 'ดี', 'พอใช้', 'ปรับปรุง'])
  expect(s.distribution.every((d) => d.count > 0)).toBe(true)
  expect(s.distribution.reduce((n, d) => n + d.count, 0)).toBe(s.rows.length)
})

test('page shows 5 grade cards and expanding teacher-a lists 6 evaluators with the average', async () => {
  const { wrapper } = await mountPage({ route: '/hr/summary?round=2569-2', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.findAll('[data-test^=grade-]')).toHaveLength(5)
  expect(wrapper.text()).toContain('คะแนนสุดท้าย = ค่าเฉลี่ยของผู้ประเมินทุกคน')
  const row = wrapper.findAll('[data-test=hr-summary] tbody tr').find((r) => r.text().includes('ครูสมมติ ก.'))
  await row.find('[data-test=expand]').trigger('click')
  const detail = wrapper.find('[data-test=evaluator-breakdown]')
  expect(detail.find('table').element.tBodies[0].rows).toHaveLength(6)
  expect(detail.text()).toContain('เฉลี่ย 85.71')
  expect(detail.find('table').element.tBodies[0].rows[0].textContent).toContain('ประธาน')
  expect(detail.text()).not.toContain('รองผู้อำนวยการ')
})

test('department filter narrows the rows', async () => {
  const { wrapper } = await mountPage({ route: '/hr/summary?round=2569-2', accountKey: 'hr' })
  await flushPromises()
  const before = wrapper.findAll('[data-test=hr-summary] tbody tr').length
  await wrapper.find('select[data-test=summary-dept]').setValue('d-acc')
  await flushPromises()
  const after = wrapper.findAll('[data-test=hr-summary] tbody tr').length
  expect(after).toBeLessThan(before)
})

test('announcement dialog lists only ดีเด่น and ดีมาก', async () => {
  const { wrapper } = await mountPage({ route: '/hr/summary?round=2569-2', accountKey: 'hr' })
  await flushPromises()
  await wrapper.find('[data-test=announce]').trigger('click')
  await flushPromises()
  const dialog = document.body.querySelector('[data-test=announce-list]').textContent
  expect(dialog).toContain('ครูสมมติ ก.')
  expect(dialog).toContain('ครูสมมติ ค.')
  expect(dialog).not.toContain('ครูสมมติ ข.')
  expect(dialog).not.toContain('ครูสมมติ ฌ.')
})

test('HR summary has no export buttons', async () => {
  const { wrapper } = await mountPage({ route: '/hr/summary?round=2569-2', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.text()).not.toContain('ส่งออก Excel')
  expect(wrapper.text()).not.toContain('พิมพ์สรุป PDF')
})
