import { test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { mockMatchMedia } from '../setup'
import MasterDetail, { resolveItemKey, neighborKey } from '@/components/MasterDetail.vue'

const groups = [
  { key: 'g1', label: 'ด้าน 1', items: [{ key: 'ind-1.1', label: '1.1 หลักสูตร', status: 'done' }, { key: 'ind-1.2', label: '1.2 ออกแบบ', status: 'empty' }] },
  { key: 'g2', label: 'ด้าน 2', items: [{ key: 'ind-2.1', label: '2.1 สารสนเทศ', status: 'empty' }] },
]
const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { render: () => null } }] })
const mountMD = (props) => mount(MasterDetail, {
  global: { plugins: [router] },
  props: { groups, basePath: '/me/pa/2570', progress: { done: 1, total: 3, label: 'กรอกแล้ว' }, ...props },
  slots: { detail: '<template #detail="{ item }"><div class="detail">แก้ {{ item.label }}</div></template>' },
})

test('desktop renders list and detail; clicking emits navigate', async () => {
  mockMatchMedia({ '(min-width: 1024px)': true })
  const w = mountMD({ selectedKey: 'ind-1.2' })
  expect(w.find('[data-test=md-list]').exists()).toBe(true)
  expect(w.find('.detail').text()).toBe('แก้ 1.2 ออกแบบ')
  expect(w.text()).toContain('กรอกแล้ว 1 / 3')
  expect(w.text()).toContain('1 / 2')
  expect(w.find('[aria-current="true"]').text()).toContain('1.2 ออกแบบ')
  await w.findAll('[data-test=md-item]')[2].trigger('click')
  expect(w.emitted('navigate')[0]).toEqual(['ind-2.1'])
})

test('mobile with no selection shows only the list', () => {
  mockMatchMedia({ '(max-width: 767px)': true })
  const w = mountMD({ selectedKey: null })
  expect(w.find('[data-test=md-list]').exists()).toBe(true)
  expect(w.find('.detail').exists()).toBe(false)
})

test('mobile with a selection shows only the detail and a back button', async () => {
  mockMatchMedia({ '(max-width: 767px)': true })
  const w = mountMD({ selectedKey: 'ind-1.1' })
  expect(w.find('[data-test=md-list]').exists()).toBe(false)
  expect(w.find('.detail').exists()).toBe(true)
  await w.find('[data-test=md-back]').trigger('click')
  expect(w.emitted('navigate')[0]).toEqual([null])
})

test('prev / next buttons emit', async () => {
  mockMatchMedia({ '(min-width: 1024px)': true })
  const w = mountMD({ selectedKey: 'ind-1.2' })
  await w.find('[data-test=md-next]').trigger('click')
  await w.find('[data-test=md-prev]').trigger('click')
  expect(w.emitted('next')).toHaveLength(1)
  expect(w.emitted('prev')).toHaveLength(1)
})

test('resolveItemKey redirects unknown keys', () => {
  expect(resolveItemKey(groups, 'ind-9.9', false)).toEqual({ key: 'ind-1.1', redirect: true })
  expect(resolveItemKey(groups, 'ind-9.9', true)).toEqual({ key: null, redirect: true })
  expect(resolveItemKey(groups, null, false)).toEqual({ key: 'ind-1.1', redirect: true })
  expect(resolveItemKey(groups, null, true)).toEqual({ key: null, redirect: false })
  expect(resolveItemKey(groups, 'ind-2.1', true)).toEqual({ key: 'ind-2.1', redirect: false })
})

test('neighborKey crosses groups', () => {
  expect(neighborKey(groups, 'ind-1.2', 1)).toBe('ind-2.1')
  expect(neighborKey(groups, 'ind-2.1', 1)).toBeNull()
  expect(neighborKey(groups, 'ind-1.1', -1)).toBeNull()
  expect(neighborKey(groups, 'ind-2.1', -1)).toBe('ind-1.2')
})
