import { test, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { completeSalary } from '../helpers/completeSalary'
import { mockMatchMedia } from '../setup'
import { scoresOf } from '@/api/mock/scores'
import { formatScore } from '@/utils/format'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

const pickLevel = async (wrapper, scope, level) => {
  const input = wrapper.find(`[data-test=${scope}] input[type=radio][value="${level}"]`)
  await input.trigger('change')
  await flushPromises()
}

test('PA1 not submitted → empty state that links to PA1', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2570-1', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.text()).toContain('ทำ PA1 ให้เสร็จก่อน')
  const link = wrapper.findAll('a').find((a) => a.text().includes('ไปทำ PA1'))
  expect(link.attributes('href')).toContain('/me/pa/2570')
})

test('[Review Focus 4] unknown round shows "ไม่พบรอบประเมินนี้"', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/9999-9', accountKey: 'teacher-b' })
  await flushPromises()
  expect(wrapper.text()).toContain('ไม่พบรอบประเมินนี้')
  expect(wrapper.text()).toContain('กลับหน้าแรก')
})

test('/me/salary resolves the open round and first item', async () => {
  const { router } = await mountPage({ route: '/me/salary', accountKey: 'teacher-b' })
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/me/salary/2570-1/ind-1.1')
})

test('choosing level 4 at 1.4 updates the component 1 KPI by the formula', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/salary/2570-1/ind-1.4', accountKey: 'teacher-b' })
  await flushPromises()
  const ev = db.get('salaryEvaluations', 'se-u-t02-2570-1')
  const pa = db.get('paAgreements', ev.paId)
  const id = pa.indicators.find((i) => i.part === 'standard' && i.code === '1.4').id
  const next = structuredClone(ev.self)
  next.c1[id] = { ...next.c1[id], level: 4 }
  const expected = scoresOf(pa, next)
  expect(wrapper.find('[data-test=self-item]').text()).toContain(pa.entries.find((e) => e.indicatorId === id).tasks)
  await pickLevel(wrapper, 'self-level', 4)
  expect(wrapper.find('[data-test=kpi-c1]').text()).toContain(formatScore(expected.c1))
  expect(wrapper.find('[data-test=kpi-total]').text()).toContain(formatScore(expected.total))
})

test('component 2 level 4 shows "= 8 คะแนน"', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2570-1?tab=c2', accountKey: 'teacher-b' })
  await flushPromises()
  await pickLevel(wrapper, 'c2-level', 4)
  expect(wrapper.find('[data-test=c2-points]').text()).toBe('= 8 คะแนน')
})

test('component 3 shows the 10 official items without pending tags', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2570-1?tab=c3', accountKey: 'teacher-b' })
  await flushPromises()
  expect(wrapper.findAll('[data-test=c3-item]')).toHaveLength(10)
  expect(wrapper.text()).not.toContain('รอรายการจากแบบฟอร์มจริง')
  expect(wrapper.text()).toContain('ยึดมั่นในสถาบันหลักของประเทศ')
  expect(wrapper.text()).toContain('มีวินัยและการรักษาวินัย')
})

test('incomplete self-assessment cannot be sent and lists what is missing', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2570-1/ind-1.1', accountKey: 'teacher-b' })
  await flushPromises()
  expect(wrapper.find('[data-test=submit-salary]').attributes('disabled')).toBeDefined()
  const missing = wrapper.find('[data-test=salary-missing]').text()
  expect(missing).toContain('องค์ 1 ยังไม่ประเมิน 9 ข้อ')
  expect(missing).toContain('องค์ 3 ยังไม่ประเมิน 10 ข้อ')
})

test('[Review Focus 3] complete self-assessment is sent once and stays editable', async () => {
  const { wrapper, db } = await mountPage({
    route: '/me/salary/2570-1/ind-1.1',
    accountKey: 'teacher-b',
    beforeMount: ({ db }) => completeSalary(db, 'se-u-t02-2570-1'),
  })
  await flushPromises()
  const spy = vi.spyOn(api.teacher, 'submitSalary')
  await wrapper.find('[data-test=submit-salary]').trigger('click')
  await flushPromises()
  const accept = document.body.querySelector('.p-confirmdialog-accept-button')
  accept.click()
  accept.click()
  await flushPromises()
  expect(spy).toHaveBeenCalledTimes(1)
  expect(db.get('salaryEvaluations', 'se-u-t02-2570-1').status).toBe('submitted')
  expect(wrapper.find('[data-test=self-level] input[value="1"]').attributes('disabled')).toBeUndefined()
  spy.mockRestore()
})

test('teacher-c: locked because evaluators started; levels are read-only', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2570-1/ind-1.1', accountKey: 'teacher-c' })
  await flushPromises()
  expect(wrapper.text()).toContain('ล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน')
  const radios = wrapper.findAll('[data-test=self-level] input[type=radio]')
  expect(radios.some((r) => r.attributes('disabled') !== undefined)).toBe(true)
  expect(wrapper.find('[data-test=submit-salary]').exists()).toBe(false)
})

test('saveSalary refuses changes once evaluators started', async () => {
  await mountPage({ route: '/login' })
  await expect(api.teacher.saveSalary('se-u-t03-2570-1', { self: {} })).rejects.toMatchObject({ code: 'CONFLICT' })
})

test('salary page opens the self-assessment document', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  await wrapper.find('[data-test=open-self-doc]').trigger('click')
  await flushPromises()
  expect(document.body.querySelector('[role=dialog] [data-test=doc-self]')).not.toBeNull()
  wrapper.unmount()
})

test('[review] opening the self-assessment document right after a change includes it', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/salary/2570-1/ind-1.4', accountKey: 'teacher-b' })
  await flushPromises()
  const ev = db.get('salaryEvaluations', 'se-u-t02-2570-1')
  const pa = db.get('paAgreements', ev.paId)
  const id = pa.indicators.find((i) => i.part === 'standard' && i.code === '1.4').id
  const before = ev.self.c1[id]?.level ?? null
  const level = before === 2 ? 3 : 2
  await pickLevel(wrapper, 'self-level', level)
  await wrapper.find('[data-test=open-self-doc]').trigger('click')
  await flushPromises()
  const row = document.body.querySelector('[role=dialog] [data-test="part1-row-1.4"]')
  expect(row.textContent).toContain(String(level))
  wrapper.unmount()
})

test('KPI full scores come from the PA groups; the component 2 level is stored on its item', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/salary/2570-1?tab=c2', accountKey: 'teacher-b' })
  await flushPromises()
  expect(wrapper.find('[data-test=kpi-c1]').text()).toContain('/ 80')
  expect(wrapper.find('[data-test=kpi-c2]').text()).toContain('/ 10')
  expect(wrapper.find('[data-test=kpi-c3]').text()).toContain('/ 10')
  await pickLevel(wrapper, 'c2-level', 3)
  await flushPromises()
  await new Promise((r) => setTimeout(r, 1100))
  await flushPromises()
  const ev = db.get('salaryEvaluations', 'se-u-t02-2570-1')
  const pa = db.get('paAgreements', ev.paId)
  expect(ev.self.c2[`${pa.standing}:assigned:1`].level).toBe(3)
  expect(Array.isArray(ev.self.c2Tasks)).toBe(true)
})

test('a yes/no group shows มี / ไม่มี to the teacher', async () => {
  const { wrapper } = await mountPage({
    route: '/me/salary/2570-1?tab=c3', accountKey: 'teacher-b',
    beforeMount: ({ db }) => {
      const pa = db.find('paAgreements', (p) => p.userId === 'u-t02' && p.fiscalYear === 2570)[0]
      db.update('paAgreements', pa.id, { groups: pa.groups.map((g) => (g.kind === 'conduct' ? { ...g, type: 'yes_no' } : g)) })
    },
  })
  await flushPromises()
  const first = wrapper.find('[data-test=c3-item]')
  expect(first.findAll('label.level').map((l) => l.text())).toEqual(['มี', 'ไม่มี'])
})
