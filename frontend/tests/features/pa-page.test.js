import { test, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

test('/me/pa resolves the current fiscal year and the first item on desktop', async () => {
  const { router } = await mountPage({ route: '/me/pa', accountKey: 'teacher-a' })
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/me/pa/2570/basic')
})

test('teacher-a sees progress 12 / 22 and the basic info form', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.text()).toContain('กรอกแล้ว 12 / 22')
  expect(wrapper.text()).toContain('ลักษณะงานสอน')
  expect(wrapper.text()).toContain('ผู้อำนวยการสมมติ')
})

test('adding a workload row in 1.4 autosaves and raises progress to 13', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/pa/2570/workload-1.4', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.find('[data-test=wl-total]').text()).toContain('22')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await wrapper.find('[data-test=wl-add]').trigger('click')
  await wrapper.find('input[data-test=wl-title]').setValue('โครงการตัวอย่าง')
  await wrapper.find('input[data-test=wl-hours]').setValue('1')
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await flushPromises()
  expect(wrapper.text()).toContain('กรอกแล้ว 13 / 22')
  expect(wrapper.find('[data-test=wl-total]').text()).toContain('23')
  expect(wrapper.text()).toMatch(/บันทึกแล้ว \d{1,2}:\d{2} น\./)
  const pa = db.get('paAgreements', 'pa-u-t01-2570')
  expect(pa.workload.some((r) => r.categoryCode === '1.4' && r.hours === 1)).toBe(true)
})

test('locked PA (teacher-c) shows read-only workload with a banner', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/workload-1.1', accountKey: 'teacher-c' })
  await flushPromises()
  expect(wrapper.text()).toContain('ข้อตกลงล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน เพิ่มหลักฐานได้')
  expect(wrapper.find('input[data-test=wl-title]').attributes('readonly')).toBeDefined()
  expect(wrapper.find('[data-test=wl-add]').exists()).toBe(false)
})

test('[Review Focus 4] unknown item key redirects to the first item', async () => {
  const { router } = await mountPage({ route: '/me/pa/2570/ind-9.9', accountKey: 'teacher-a' })
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/me/pa/2570/basic')
})

test('unknown fiscal year shows not found', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2400', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.text()).toContain('ไม่พบ PA1 ของปีงบประมาณ 2400')
})

test('savePa rejects text changes once locked but accepts evidence', async () => {
  await mountPage({ route: '/login' })
  const { pa } = await api.teacher.getPa('u-t03', 2570)
  const changed = pa.entries.map((e, i) => (i === 0 ? { ...e, tasks: 'แก้ข้อความ' } : e))
  await expect(api.teacher.savePa('u-t03', 2570, { entries: changed })).rejects.toMatchObject({ code: 'CONFLICT' })
  const withEvidence = pa.entries.map((e, i) => (i === 0 ? { ...e, evidence: [] } : e))
  const saved = await api.teacher.savePa('u-t03', 2570, { entries: withEvidence })
  expect(saved.entries[0].evidence).toEqual([])
})

test('[final review] logging out right after typing keeps the typed text', async () => {
  const { wrapper, router, db } = await mountPage({ route: '/me/pa/2570/workload-1.4', accountKey: 'teacher-a' })
  await flushPromises()
  await wrapper.find('[data-test=wl-add]').trigger('click')
  await wrapper.find('input[data-test=wl-title]').setValue('พิมพ์แล้วออกจากระบบทันที')
  await wrapper.find('[data-test=user-menu]').trigger('click')
  const logout = wrapper.findAll('[role=menuitem]').find((b) => b.text().includes('ออกจากระบบ'))
  await logout.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/login')
  expect(db.get('paAgreements', 'pa-u-t01-2570').workload.some((r) => r.title === 'พิมพ์แล้วออกจากระบบทันที')).toBe(true)
  expect(document.body.textContent).not.toContain('Cannot read properties')
})

test('challenge section shows the expected-level paragraph of the PA standing', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570/challenge-method', accountKey: 'teacher-a' })
  expect(wrapper.find('[data-test=expected-level]').text()).toContain('การแก้ไขปัญหา การจัดการเรียนรู้และพัฒนาคุณภาพการเรียนรู้ของผู้เรียน')
})
