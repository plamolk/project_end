import { test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { mockMatchMedia } from '../setup'
import StatusBadge from '@/components/StatusBadge.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import StatusStepper from '@/components/StatusStepper.vue'
import KpiCard from '@/components/KpiCard.vue'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'

const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)*', component: { render: () => null } }] })
const g = { global: { plugins: [router] } }

test('StatusBadge shows Thai label with decorative icon', () => {
  const w = mount(StatusBadge, { props: { kind: 'grade', value: 'very_good' } })
  expect(w.text()).toContain('ดีมาก')
  expect(w.find('svg').attributes('aria-hidden')).toBe('true')
})

test('StatusBadge progress shows x / y', () => {
  const w = mount(StatusBadge, { props: { kind: 'progress', value: { done: 12, total: 22 } } })
  expect(w.text()).toContain('12 / 22')
})

test('ResponsiveTable renders cards on mobile', () => {
  mockMatchMedia({ '(max-width: 767px)': true })
  const w = mount(ResponsiveTable, { props: { columns: [{ key: 'name', label: 'ชื่อ', primary: true }, { key: 'score', label: 'คะแนน' }], rows: [{ id: 1, name: 'ก', score: 1 }, { id: 2, name: 'ข', score: 2 }], rowKey: 'id' } })
  expect(w.findAll('[data-test=row-card]')).toHaveLength(2)
  expect(w.find('table').exists()).toBe(false)
  expect(w.text()).toContain('คะแนน')
})

test('ResponsiveTable renders a table on desktop with expandable rows', async () => {
  mockMatchMedia({ '(min-width: 1024px)': true })
  const w = mount(ResponsiveTable, {
    props: { columns: [{ key: 'name', label: 'ชื่อ' }], rows: [{ id: 1, name: 'ก' }], rowKey: 'id', expandable: true },
    slots: { expanded: '<p class="detail">รายละเอียด</p>' },
  })
  expect(w.find('table').exists()).toBe(true)
  expect(w.find('.detail').exists()).toBe(false)
  await w.find('[data-test=expand]').trigger('click')
  expect(w.find('.detail').exists()).toBe(true)
})

test('StatusStepper marks the current step', () => {
  const w = mount(StatusStepper, { ...g, props: { steps: [{ label: 'PA1', status: 'current', detail: 'กรอกแล้ว 12 / 22' }, { label: 'เลื่อนขั้น', status: 'locked', detail: 'รอ PA1' }] } })
  expect(w.find('[aria-current="step"]').text()).toContain('PA1')
  expect(w.text()).toContain('กรอกแล้ว 12 / 22')
})

test('KpiCard uses fade-up AOS only', () => {
  const w = mount(KpiCard, { props: { label: 'องค์ 1', value: '33', suffix: '/ 80', aosDelay: 50 } })
  expect(w.attributes('data-aos')).toBe('fade-up')
  expect(w.attributes('data-aos-delay')).toBe('50')
  expect(w.text()).toContain('/ 80')
})

test('PageHeader shows breadcrumb and autosave state', () => {
  const w = mount(PageHeader, { ...g, props: { title: 'PA1', breadcrumb: [{ label: 'หน้าแรก', to: '/' }, { label: 'PA1' }], autosave: { state: 'saved', savedAt: '2026-12-10T03:42:00Z' } } })
  expect(w.find('h1').text()).toBe('PA1')
  expect(w.text()).toContain('บันทึกแล้ว 10:42 น.')
  expect(w.find('nav[aria-label="breadcrumb"]').exists()).toBe(true)
})

test('EmptyState, ErrorState, ReadOnlyBanner, SkeletonBlock', async () => {
  const e = mount(EmptyState, { ...g, props: { title: 'ยังไม่มีข้อมูล', body: 'เริ่มจากปุ่มด้านล่าง', actionLabel: 'ไปทำ PA1', actionTo: '/me/pa' } })
  expect(e.find('a').text()).toBe('ไปทำ PA1')
  const er = mount(ErrorState, { props: { message: 'โหลดไม่สำเร็จ' } })
  await er.find('button').trigger('click')
  expect(er.emitted('retry')).toHaveLength(1)
  expect(mount(ReadOnlyBanner, { props: { message: 'ดูได้อย่างเดียว' } }).attributes('role')).toBe('status')
  expect(mount(SkeletonBlock, { props: { lines: 4 } }).findAll('[data-test=skeleton-line]')).toHaveLength(4)
})
