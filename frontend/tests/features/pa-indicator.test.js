import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

const itemFor = (wrapper, prefix) => wrapper.findAll('[data-test=md-item]').find((b) => b.text().startsWith(prefix))

test('indicator form shows the standard description and inserts a suggestion chip', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/pa/2570/ind-1.4', accountKey: 'teacher-a' })
  await flushPromises()
  const pa = db.get('paAgreements', 'pa-u-t01-2570')
  const ind = pa.indicators.find((i) => i.part === 'standard' && i.code === '1.4')
  expect(wrapper.find('[data-test=standard-description]').text()).toContain(ind.description)
  const chip = wrapper.find('[data-test=suggestion]')
  await chip.trigger('click')
  expect(wrapper.find('[data-test=field-indicator] textarea').element.value).toContain(ind.suggestions[0])
})

test('filling all three fields of 1.4 marks it done and raises progress', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/ind-1.4', accountKey: 'teacher-a' })
  await flushPromises()
  expect(itemFor(wrapper, '1.4 สร้าง').text()).toContain('ยังไม่กรอก')
  await wrapper.find('[data-test=field-tasks] textarea').setValue('สร้างบทเรียนออนไลน์ตัวอย่าง')
  await wrapper.find('[data-test=field-outcomes] textarea').setValue('ผู้เรียนทบทวนบทเรียนได้เอง')
  await wrapper.find('[data-test=field-indicator] textarea').setValue('ผู้เรียนร้อยละ 70 ผ่านเกณฑ์')
  expect(itemFor(wrapper, '1.4 สร้าง').text()).toContain('ครบแล้ว')
  expect(wrapper.text()).toContain('กรอกแล้ว 13 / 22')
})

test('deleting an entry asks for confirmation first', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/ind-1.1', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.text()).toContain('รายการที่ 2 จาก 2')
  await wrapper.findAll('[data-test=remove-entry]')[1].trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('รายการที่ 2 จาก 2')
  expect(document.body.textContent).toContain('ลบรายการที่ 2')
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  expect(wrapper.text()).not.toContain('รายการที่ 2 จาก 2')
  expect(wrapper.text()).toContain('รายการที่ 1 จาก 1')
})

test('adding an entry shows a second blank entry', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/ind-1.2', accountKey: 'teacher-a' })
  await flushPromises()
  await wrapper.find('[data-test=add-entry]').trigger('click')
  expect(wrapper.text()).toContain('รายการที่ 2 จาก 2')
})

test('locked PA: text is read-only but evidence and actual result stay editable', async () => {
  const { wrapper, router } = await mountPage({ route: '/me/pa/2570/ind-1.1', accountKey: 'teacher-c' })
  await flushPromises()
  expect(wrapper.find('[data-test=field-tasks] textarea').attributes('readonly')).toBeDefined()
  expect(wrapper.find('input[data-test=file-input]').exists()).toBe(true)
  expect(wrapper.find('[data-test=suggestion]').exists()).toBe(false)
  await router.push('/me/pa/2570/challenge-method')
  await flushPromises()
  expect(wrapper.find('input[data-test=challenge-title]').attributes('readonly')).toBeDefined()
  expect(wrapper.find('[data-test=field-actual] textarea').attributes('readonly')).toBeUndefined()
  expect(wrapper.text()).toContain('กรอกตอนปลายรอบ')
})
