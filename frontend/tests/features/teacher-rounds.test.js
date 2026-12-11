import { test, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import api from '@/api'

test('teacher-a: PA1 step is current with 12 / 22 and continue goes to /me/pa/2570', async () => {
  const { wrapper, router } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  const current = wrapper.find('[aria-current="step"]')
  expect(current.text()).toContain('PA1')
  expect(current.text()).toContain('กรอกแล้ว 12 / 22')
  const next = wrapper.find('[data-test=next-action]')
  expect(next.text()).toBe('ทำ PA1 ต่อ')
  await next.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toMatch(/^\/me\/pa\/2570(\/|$)/)
})

test('teacher-a history lists 2569 round 2 at 86.40 (ดีมาก)', async () => {
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  const history = wrapper.find('[data-test=history]').text()
  expect(history).toContain('2569 รอบ 2')
  expect(history).toContain('86.40')
  expect(history).toContain('ดีมาก')
  expect(history).toContain('82.10')
})

test('teacher-b: salary step is current and signed file warning shows', async () => {
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-b' })
  expect(wrapper.find('[aria-current="step"]').text()).toContain('ประเมินเลื่อนขั้น')
  expect(wrapper.find('[data-test=next-action]').text()).toBe('ประเมินตนเองต่อ')
  expect(wrapper.text()).toContain('ยังไม่ได้แนบไฟล์ PA ที่ลงนามแล้ว')
})

test('teacher-a has no signed-file warning (PA1 not submitted yet)', async () => {
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  expect(wrapper.text()).not.toContain('ยังไม่ได้แนบไฟล์ PA ที่ลงนามแล้ว')
})

test('teacher-c (locked): evaluator step shows confirmations', async () => {
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-c' })
  const current = wrapper.find('[aria-current="step"]')
  expect(current.text()).toContain('ผู้ประเมิน')
  expect(current.text()).toMatch(/ยืนยันแล้ว \d+ \/ \d+/)
})

test('dashboard shows at most 3 notifications', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a' })
  expect(wrapper.findAll('[data-test=dash-notification]').length).toBeLessThanOrEqual(3)
  expect(db.find('notifications', (n) => n.userId === 'u-t01').length).toBeGreaterThan(0)
})

test('getDashboard for a teacher outside the open round returns no current round', async () => {
  await mountPage({ route: '/login' })
  const d = await api.teacher.getDashboard('u-t15')
  expect(d.currentRound).toBeNull()
  expect(d.nextAction).toBeNull()
})

test('load failure shows retry', async () => {
  const { wrapper } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a', beforeMount: async () => {
    const { setMockFailureRate } = await import('@/api/mock/latency')
    setMockFailureRate(1)
  } })
  expect(wrapper.text()).toContain('ลองใหม่')
  const { setMockFailureRate } = await import('@/api/mock/latency')
  setMockFailureRate(0)
})
