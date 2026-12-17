import { test, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { completePa } from '../helpers/completePa'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

test('teacher-a (12 / 22) cannot submit and sees 10 missing items', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/submit', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.find('[data-test=submit-pa]').attributes('disabled')).toBeDefined()
  expect(wrapper.findAll('[data-test=missing-item]')).toHaveLength(10)
  expect(wrapper.text()).toContain('ยังขาด 10 รายการ')
})

test('complete PA can be submitted once, even when confirm is clicked twice', async () => {
  const { wrapper, router, db } = await mountPage({
    route: '/me/pa/2570/submit',
    accountKey: 'teacher-a',
    beforeMount: ({ db }) => completePa(db, 'pa-u-t01-2570'),
  })
  await flushPromises()
  const spy = vi.spyOn(api.teacher, 'submitPa')
  const button = wrapper.find('[data-test=submit-pa]')
  expect(button.attributes('disabled')).toBeUndefined()
  await button.trigger('click')
  await flushPromises()
  const accept = document.body.querySelector('.p-confirmdialog-accept-button')
  expect(accept.textContent).toContain('ยืนยันส่ง')
  accept.click()
  accept.click()
  await flushPromises()
  expect(spy).toHaveBeenCalledTimes(1)
  expect(db.get('paAgreements', 'pa-u-t01-2570').status).toBe('submitted')
  expect(document.body.textContent).toContain('ส่ง PA1 แล้ว')
  await router.push('/me/rounds')
  await flushPromises()
  expect(wrapper.find('[aria-current="step"]').text()).toContain('ประเมินเลื่อนขั้น')
  spy.mockRestore()
})

test('submitPa rejects an incomplete PA with the missing keys and ignores repeats', async () => {
  const { db } = await mountPage({ route: '/login' })
  await expect(api.teacher.submitPa('u-t01', 2570)).rejects.toMatchObject({ code: 'VALIDATION' })
  try { await api.teacher.submitPa('u-t01', 2570) } catch (e) { expect(e.details.missing).toHaveLength(10) }
  const first = await api.teacher.submitPa('u-t02', 2570)
  const again = await api.teacher.submitPa('u-t02', 2570)
  expect(again.submittedAt).toBe(first.submittedAt)
  expect(db.get('paAgreements', 'pa-u-t02-2570').status).toBe('submitted')
})

test('signed files panel opens the PA1 document and limits to 5 files', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/signed', accountKey: 'teacher-b' })
  await flushPromises()
  await wrapper.find('[data-test=download-draft]').trigger('click')
  await flushPromises()
  expect(document.body.querySelector('[role=dialog] [data-test=doc-pa]')).not.toBeNull()
  expect(wrapper.text()).toContain('สูงสุด 5 ไฟล์')
  wrapper.unmount()
})
