import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const rows = (wrapper) => wrapper.findAll('[data-test=queue] tbody tr')
const rowOf = (wrapper, name) => rows(wrapper).find((r) => r.text().includes(name))

test('teacher-e as evaluator never sees their own name and is listed as department head', async () => {
  const { wrapper } = await mountPage({ route: '/evaluate', accountKey: 'teacher-e', role: 'evaluator' })
  await flushPromises()
  expect(wrapper.find('[data-test=queue]').text()).not.toContain('ครูสมมติ จ.')
  expect(rowOf(wrapper, 'ครูสมมติ ช.').text()).toContain('หัวหน้าแผนก')
  expect(rows(wrapper)).toHaveLength(4)
})

test('external evaluator sees only the 2 assigned teachers', async () => {
  const { wrapper } = await mountPage({ route: '/evaluate', accountKey: 'external' })
  await flushPromises()
  expect(rows(wrapper)).toHaveLength(2)
  expect(rows(wrapper)[0].text()).toContain('ผู้ประเมินภายนอก')
})

test('count card filters by status through the URL', async () => {
  const { wrapper, router } = await mountPage({ route: '/evaluate', accountKey: 'teacher-e', role: 'evaluator' })
  await flushPromises()
  await wrapper.find('[data-test=count-draft]').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.query.status).toBe('draft')
  expect(rows(wrapper)).toHaveLength(1)
  expect(rows(wrapper)[0].text()).toContain('ครูสมมติ ช.')
  expect(wrapper.find('[data-test=count-draft]').attributes('aria-pressed')).toBe('true')
})

test('director: actions follow teacher and assignment status', async () => {
  const { wrapper } = await mountPage({ route: '/evaluate', accountKey: 'director' })
  await flushPromises()
  expect(rows(wrapper)).toHaveLength(14)
  expect(rowOf(wrapper, 'ครูสมมติ ง.').text()).toContain('ผู้อำนวยการ')
  expect(rowOf(wrapper, 'ครูสมมติ ง.').find('[data-test=case-action]').text()).toBe('ให้คะแนน')
  expect(rowOf(wrapper, 'ครูสมมติ ค.').find('[data-test=case-action]').text()).toBe('ดูผล')
  const waiting = rowOf(wrapper, 'ครูสมมติ ก.').find('[data-test=case-action]')
  expect(waiting.text()).toBe('รอครูส่ง')
  expect(waiting.attributes('aria-disabled')).toBe('true')
  expect(wrapper.text()).toContain('ปิดการประเมิน')
})
