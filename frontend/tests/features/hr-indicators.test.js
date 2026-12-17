import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const tableRows = (wrapper) => wrapper.findAll('[data-test=indicator-table] tbody tr')
const drawer = () => document.body.querySelector('[data-test=indicator-drawer]')

test('empty standing offers copying a set; copying from ชำนาญการ gives 22 items', async () => {
  const { wrapper } = await mountPage({
    route: '/hr/indicators?tab=senior_professional', accountKey: 'hr',
    beforeMount: ({ db }) => { db.find('indicators', (i) => i.standing === 'senior_professional').forEach((i) => db.remove('indicators', i.id)) },
  })
  await flushPromises()
  expect(wrapper.text()).toContain('ยังไม่มีชุดตัวชี้วัดของวิทยฐานะนี้')
  await wrapper.find('[data-test=copy-set]').trigger('click')
  await flushPromises()
  const select = document.body.querySelector('select[data-test=copy-source]')
  select.value = 'professional'
  select.dispatchEvent(new Event('change'))
  document.body.querySelector('[data-test=copy-confirm]').click()
  await flushPromises()
  expect(tableRows(wrapper)).toHaveLength(22)
  expect(wrapper.find('[data-test=tab-senior_professional]').text()).toContain('22')
})

test('deleting an indicator that is already used shows the conflict message', async () => {
  const { wrapper } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  const row = tableRows(wrapper).find((r) => r.text().includes('สร้างและหรือพัฒนาหลักสูตร'))
  await row.find('[data-test=edit-indicator]').trigger('click')
  await flushPromises()
  expect(drawer().textContent).toContain('การแก้ไขมีผลกับ PA1 ที่เริ่มหลังจากนี้เท่านั้น')
  drawer().querySelector('[data-test=ind-delete]').click()
  await flushPromises()
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  expect(drawer().textContent).toContain('ตัวชี้วัดนี้ถูกใช้แล้ว ลบไม่ได้ แก้ชื่อได้')
})

test('renaming an indicator does not change PA1 that already started', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  const row = tableRows(wrapper).find((r) => r.text().includes('สร้างและหรือพัฒนาหลักสูตร'))
  await row.find('[data-test=edit-indicator]').trigger('click')
  await flushPromises()
  const input = drawer().querySelector('input[data-test=ind-title]')
  input.value = 'ชื่อใหม่ทดสอบ'
  input.dispatchEvent(new Event('input'))
  await flushPromises()
  drawer().querySelector('[data-test=ind-save]').click()
  await flushPromises()
  expect(db.get('indicators', 'professional:standard:1.1').title).toBe('ชื่อใหม่ทดสอบ')
  const { pa } = await api.teacher.getPa('u-t01', 2570)
  expect(pa.indicators.find((i) => i.id === 'professional:standard:1.1').title).toBe('สร้างและหรือพัฒนาหลักสูตร')
})

test('c3 shows the official text; editing a placeholder item removes its tag', async () => {
  const { wrapper } = await mountPage({
    route: '/hr/indicators?tab=c23', accountKey: 'hr',
    beforeMount: ({ db }) => { db.update('c3Items', 'c3-2', { text: '[รอข้อความจากแบบฟอร์มจริง]', isPlaceholder: true }) },
  })
  expect(wrapper.find('[data-test=c3-row-10] textarea').element.value).toBe('มีวินัยและการรักษาวินัย')
  await flushPromises()
  const row = () => wrapper.find('[data-test=c3-row-2]')
  expect(row().text()).toContain('รอรายการจากแบบฟอร์มจริง')
  await row().find('textarea[data-test=c3-text]').setValue('ข้อความข้อ 2 จากแบบฟอร์มจริง')
  await row().find('[data-test=c3-save]').trigger('click')
  await flushPromises()
  expect(row().text()).not.toContain('รอรายการจากแบบฟอร์มจริง')
  expect(wrapper.text()).toContain('ทำงานที่ได้รับมอบหมายสำเร็จตั้งแต่ร้อยละ 80 ขึ้นไป')
})

test('copy onto a standing that already has a set is refused', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.copyIndicatorSet('none', 'professional')).rejects.toMatchObject({ code: 'CONFLICT' })
})
