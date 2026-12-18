import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'

// PA ที่เริ่มหลังงานบุคลากรแก้หมวด: หน้าจอต้องแสดงคะแนนเต็มและระดับตามหมวดของ PA นั้น ไม่ใช่ 60/20/10/10 ของแม่แบบ
beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

const CHANGED = { standard: 50, challenge: 25, assigned: 10, conduct: 15 }
function changeGroups({ db }) {
  const ev = db.get('salaryEvaluations', 'se-u-t01-2569-2')
  const pa = db.get('paAgreements', ev.paId)
  db.update('paAgreements', pa.id, {
    groups: pa.groups.map((g) => ({ ...g, fullScore: CHANGED[g.kind], ...(g.kind === 'assigned' ? { type: 'scale4' } : {}) })),
  })
}

test('salary tabs show each component full score from the PA groups', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2569-2', accountKey: 'teacher-a', beforeMount: changeGroups })
  await flushPromises()
  const tabs = wrapper.findAll('nav[aria-label=องค์ประกอบ] a').map((a) => a.text())
  expect(tabs[0]).toContain('· 75')
  expect(tabs[1]).toContain('· 10')
  expect(tabs[2]).toContain('· 15')
})

test('องค์ 2 switched to scale 1–4: label says 1–4 and the 1–5 criteria are not shown', async () => {
  const { wrapper } = await mountPage({ route: '/me/salary/2569-2?tab=c2', accountKey: 'teacher-a', beforeMount: changeGroups })
  await flushPromises()
  const picker = wrapper.find('[data-test=c2-level]')
  expect(picker.find('legend').text()).toContain('1–4')
  expect(picker.findAll('input[type=radio]')).toHaveLength(4)
  expect(wrapper.text()).not.toContain('ดูเกณฑ์ระดับ')
})

test('summary table full-score column follows the PA groups', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a', beforeMount: changeGroups })
  await flushPromises()
  const full = (key) => wrapper.find(`[data-test=row-${key}]`).findAll('td').at(-1).text()
  expect(full('c1Part1')).toBe('50')
  expect(full('c1Part2')).toBe('25')
  expect(full('c1')).toBe('75')
  expect(full('c3')).toBe('15')
  expect(wrapper.find('[data-test=row-c1Part1]').text()).not.toContain('15 ข้อ')
})

test('HR summary headers carry no fixed full scores (they can differ per PA)', async () => {
  const { wrapper } = await mountPage({ route: '/hr/summary?round=2569-2', accountKey: 'hr' })
  await flushPromises()
  const heads = wrapper.findAll('th').map((t) => t.text())
  expect(heads).toContain('องค์ 1')
  expect(heads.some((h) => /องค์ [123] \(\d+\)/.test(h))).toBe(false)
})

test('groups dialog labels its columns', async () => {
  const { wrapper } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  await wrapper.find('[data-test=edit-groups]').trigger('click')
  await flushPromises()
  const head = document.body.querySelector('[data-test=groups-dialog] [data-test=groups-head]')
  expect(head).not.toBeNull()
  const text = head.textContent
  expect(text).toContain('ชื่อหมวด')
  expect(text).toContain('ชนิด')
  expect(text).toContain('คะแนนเต็ม')
})
