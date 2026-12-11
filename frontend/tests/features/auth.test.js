import { test, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import api from '@/api'

async function clickDemo(wrapper, key) {
  await wrapper.find(`[data-test="demo-${key}"]`).trigger('click')
  await flushPromises()
}

test('login page has Google/SSO buttons, no password field, and demo accounts', async () => {
  const { wrapper } = await mountPage({ route: '/login' })
  expect(wrapper.text()).toContain('เข้าสู่ระบบด้วย Google')
  expect(wrapper.text()).toContain('เข้าสู่ระบบด้วย SSO ของวิทยาลัย')
  expect(wrapper.text()).toContain('ระบบนี้ไม่มีการสมัครเอง ติดต่อแอดมินของวิทยาลัย')
  expect(wrapper.find('input[type=password]').exists()).toBe(false)
  expect(wrapper.findAll('[data-test^="demo-"]').length).toBe(9)
})

test('Google button points to the demo accounts in mock mode', async () => {
  const { wrapper } = await mountPage({ route: '/login' })
  await wrapper.find('[data-test=google]').trigger('click')
  expect(wrapper.text()).toContain('โหมดตัวอย่าง: เลือกบัญชีด้านล่าง')
})

test('teacher-a goes straight to /me/rounds', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await clickDemo(wrapper, 'teacher-a')
  expect(router.currentRoute.value.path).toBe('/me/rounds')
})

test('redirect query is honoured after login', async () => {
  const { wrapper, router } = await mountPage({ route: '/login?redirect=/me/summary' })
  await clickDemo(wrapper, 'teacher-a')
  expect(router.currentRoute.value.path).toBe('/me/summary')
})

test('external redirect targets are ignored', async () => {
  const { wrapper, router } = await mountPage({ route: '/login?redirect=//evil.example' })
  await clickDemo(wrapper, 'teacher-a')
  expect(router.currentRoute.value.path).toBe('/me/rounds')
})

test('teacher-e chooses between two roles with pending counts', async () => {
  const { wrapper, router, auth } = await mountPage({ route: '/login' })
  await clickDemo(wrapper, 'teacher-e')
  expect(router.currentRoute.value.path).toBe('/choose-role')
  const cards = wrapper.findAll('[data-test^="role-"]')
  expect(cards.map((c) => c.attributes('data-test'))).toEqual(['role-teacher', 'role-evaluator'])
  expect(wrapper.text()).toContain('ครูที่รอให้คะแนน 2 คน')
  await wrapper.find('[data-test=role-evaluator]').trigger('click')
  await flushPromises()
  expect(auth.currentRole).toBe('evaluator')
  expect(router.currentRoute.value.path).toBe('/evaluate')
})

test('admin must pass 2FA; wrong code shows an error', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await clickDemo(wrapper, 'admin')
  expect(router.currentRoute.value.path).toBe('/login/2fa')
  const boxes = wrapper.findAll('input[data-test=otp]')
  expect(boxes).toHaveLength(6)
  expect(boxes[0].attributes('inputmode')).toBe('numeric')
  expect(wrapper.text()).toContain('รหัสตัวอย่าง 123456')
  await boxes[0].setValue('000000')
  await flushPromises()
  expect(wrapper.text()).toContain('รหัสไม่ถูกต้อง ลองใหม่')
  await wrapper.findAll('input[data-test=otp]')[0].setValue('123456')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/admin/users')
})

test('unknown account shows the not-found page', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await clickDemo(wrapper, 'not-found')
  expect(router.currentRoute.value.path).toBe('/login/not-found')
  expect(wrapper.text()).toContain('ไม่พบบัญชีนี้ในระบบ')
  expect(wrapper.text()).toContain('somchai.example@gmail.com')
})

test('pendingCounts per role', async () => {
  await mountPage({ route: '/login' })
  expect(await api.auth.pendingCounts('u-t05')).toEqual({ teacher: 1, evaluator: 2 })
  expect(await api.auth.pendingCounts('u-dir')).toEqual({ evaluator: 3 })
})
