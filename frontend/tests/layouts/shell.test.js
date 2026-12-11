import { test, expect } from 'vitest'
import { mockMatchMedia } from '../setup'
import { mountPage } from '../helpers/mountPage'

test('teacher on mobile sees bottom nav with 4 links, not side nav', async () => {
  mockMatchMedia({ '(max-width: 767px)': true })
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  expect(wrapper.find('[data-test=bottom-nav]').exists()).toBe(true)
  expect(wrapper.findAll('[data-test=bottom-nav] a')).toHaveLength(4)
  expect(wrapper.find('[data-test=side-nav]').exists()).toBe(false)
})

test('desktop shows side nav and header with college name and logo', async () => {
  mockMatchMedia({ '(min-width: 1024px)': true })
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  expect(wrapper.find('[data-test=side-nav]').exists()).toBe(true)
  expect(wrapper.find('[data-test=bottom-nav]').exists()).toBe(false)
  expect(wrapper.text()).toContain('วิทยาลัยพณิชยการบางนา')
  expect(wrapper.find('img[alt="ตราสำนักงานคณะกรรมการการอาชีวศึกษา"]').exists()).toBe(true)
})

test('teacher cannot open HR pages', async () => {
  const { router } = await mountPage({ route: '/hr/rounds', accountKey: 'teacher-a' })
  expect(router.currentRoute.value.path).toBe('/403')
})

test('admin sees read-only HR page', async () => {
  const { router, auth } = await mountPage({ route: '/hr/summary', accountKey: 'admin', twoFactor: true })
  expect(router.currentRoute.value.path).toBe('/hr/summary')
  expect(auth.isReadOnly(router.currentRoute.value)).toBe(true)
})

test('bell shows unread dot and lists notifications', async () => {
  mockMatchMedia({ '(min-width: 1024px)': true })
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  const bell = wrapper.find('[data-test=bell]')
  expect(bell.attributes('aria-label')).toContain('1 รายการใหม่')
  await bell.trigger('click')
  expect(wrapper.text()).toContain('PA1 ปีงบ 2570 ยังกรอกไม่ครบ')
})

test('unknown route shows 404 page', async () => {
  const { wrapper } = await mountPage({ route: '/nope', accountKey: 'teacher-a' })
  expect(wrapper.text()).toContain('ไม่พบหน้าที่ต้องการ')
})
