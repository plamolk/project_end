import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

test('public link shows the teacher and the result without logging in', async () => {
  const { wrapper } = await mountPage({ route: '/share/demo-public' })
  await flushPromises()
  expect(wrapper.find('[data-test=side-nav]').exists()).toBe(false)
  expect(wrapper.text()).toContain('ครูสมมติ ก.')
  expect(wrapper.find('[data-test=share-total]').text()).toContain('85.71')
  expect(wrapper.find('[data-test=share-total]').text()).toContain('ดีมาก')
  expect(wrapper.text()).toContain('วิทยาลัยพณิชยการบางนา')
})

test('evaluator-only link asks to log in and returns to the link', async () => {
  const { wrapper } = await mountPage({ route: '/share/demo-evaluators' })
  await flushPromises()
  const link = wrapper.findAll('a').find((a) => a.text().includes('เข้าสู่ระบบ'))
  expect(link.attributes('href')).toContain('/login?redirect=/share/demo-evaluators')
})

test('evaluator-only link opens for the assigned evaluator and is forbidden for others', async () => {
  const ok = await mountPage({ route: '/share/demo-evaluators', accountKey: 'director' })
  await flushPromises()
  expect(ok.wrapper.text()).toContain('ครูสมมติ ค.')
  const no = await mountPage({ route: '/share/demo-evaluators', accountKey: 'teacher-a' })
  await flushPromises()
  expect(no.wrapper.text()).toContain('คุณไม่มีสิทธิ์เปิดลิงก์นี้')
})

test('expired link shows a polite notice', async () => {
  const { wrapper } = await mountPage({ route: '/share/demo-expired' })
  await flushPromises()
  expect(wrapper.text()).toContain('ลิงก์นี้หมดอายุหรือถูกยกเลิกแล้ว')
})

test('evidence shows only a count unless the teacher allows files', async () => {
  const { wrapper } = await mountPage({ route: '/share/demo-public' })
  await flushPromises()
  expect(wrapper.find('[data-test=share-evidence]').text()).toMatch(/หลักฐาน \d+ รายการ/)
  expect(wrapper.find('[data-test=share-evidence] img').exists()).toBe(false)
})

test('share data has no ID card or salary fields', async () => {
  await mountPage({ route: '/login' })
  const { data } = await api.publicApi.getShare('demo-public', null)
  const bad = /citizen|salary|idCard/i
  expect(Object.keys(data).some((k) => bad.test(k))).toBe(false)
  expect(Object.keys(data.teacher).some((k) => bad.test(k))).toBe(false)
})
