import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'
import { scoreSheet } from '@/domain/score-sheet'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const tableRows = (wrapper) => wrapper.findAll('[data-test=indicator-table] tbody tr')
const drawer = () => document.body.querySelector('[data-test=indicator-drawer]')

test('empty standing offers copying a set; copying from ชำนาญการ gives 33 items', async () => {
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
  expect(tableRows(wrapper)).toHaveLength(33)
  expect(wrapper.find('[data-test=tab-senior_professional]').text()).toContain('33')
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

const groupsCard = (w) => w.find('[data-test=groups-card]')
const dialog = () => document.body.querySelector('[data-test=groups-dialog]')
async function openGroups(wrapper) {
  await wrapper.find('[data-test=edit-groups]').trigger('click')
  await flushPromises()
}
async function setInput(sel, value) {
  const el = dialog().querySelector(sel)
  el.value = value
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'))
  await flushPromises()
}

test('the standing tab shows its 4 groups totalling 100 and there is no separate องค์ 2–3 tab', async () => {
  const { wrapper } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  const card = groupsCard(wrapper)
  expect(card.find('[data-test=groups-total]').text()).toBe('รวม 100 / 100')
  expect(card.findAll('[data-test^=group-row-]').map((r) => r.text())).toEqual([
    expect.stringContaining('ผลการปฏิบัติงานตามมาตรฐานตำแหน่ง'),
    expect.stringContaining('ประเด็นท้าทาย'),
    expect.stringContaining('การมีส่วนร่วมในการพัฒนาการศึกษา'),
    expect.stringContaining('วินัย คุณธรรม จริยธรรม'),
  ])
  expect(card.find('[data-test=group-row-standard]').text()).toContain('60')
  expect(wrapper.find('[data-test=tab-c23]').exists()).toBe(false)
  expect(tableRows(wrapper).some((r) => r.text().includes('มีวินัยและการรักษาวินัย'))).toBe(true)
})

test('[Review Focus 2] group full scores that do not total 100 are refused and nothing is stored', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  await openGroups(wrapper)
  await setInput('[data-test=group-full-standard]', '59')
  expect(dialog().querySelector('[data-test=groups-live-total]').textContent).toContain('99')
  dialog().querySelector('[data-test=groups-save]').click()
  await flushPromises()
  expect(dialog().querySelector('[data-test=groups-error]').textContent).toBe('ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก')
  expect(db.get('indicatorGroups', 'professional:g:standard').fullScore).toBe(60)
})

test('HR changes full scores and a group type; it is saved and logged', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  await openGroups(wrapper)
  await setInput('[data-test=group-full-standard]', '50')
  await setInput('[data-test=group-full-challenge]', '30')
  await setInput('[data-test=group-type-challenge]', 'yes_no')
  dialog().querySelector('[data-test=groups-save]').click()
  await flushPromises()
  expect(db.get('indicatorGroups', 'professional:g:standard').fullScore).toBe(50)
  expect(db.get('indicatorGroups', 'professional:g:challenge')).toMatchObject({ fullScore: 30, type: 'yes_no' })
  expect(db.all('auditLogs').at(-1)).toMatchObject({ actorId: 'u-hr', action: 'indicator.groups' })
  expect(groupsCard(wrapper).find('[data-test=group-row-challenge]').text()).toContain('มี / ไม่มี')
})

test('[Review Focus 4] a weight of 0, negative or blank is refused', async () => {
  const { wrapper } = await mountPage({ route: '/hr/indicators?tab=professional', accountKey: 'hr' })
  await flushPromises()
  const row = tableRows(wrapper).find((r) => r.text().includes('วิธีการดำเนินการให้บรรลุผล'))
  expect(row.text()).toContain('20')
  await row.find('[data-test=edit-indicator]').trigger('click')
  await flushPromises()
  for (const bad of ['0', '-5', '']) {
    const input = drawer().querySelector('input[data-test=ind-weight]')
    input.value = bad
    input.dispatchEvent(new Event('input'))
    await flushPromises()
    drawer().querySelector('[data-test=ind-save]').click()
    await flushPromises()
    expect(drawer().textContent).toContain('น้ำหนักต้องมากกว่า 0')
  }
})

test('component 3 items are edited inside the standing; the drawer shows no scale choice', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/indicators?tab=expert', accountKey: 'hr' })
  await flushPromises()
  const row = tableRows(wrapper).find((r) => r.text().includes('มีวินัยและการรักษาวินัย'))
  await row.find('[data-test=edit-indicator]').trigger('click')
  await flushPromises()
  expect(drawer().textContent).not.toContain('สเกล')
  const title = drawer().querySelector('input[data-test=ind-title]')
  title.value = 'มีวินัยและการรักษาวินัย (แก้)'
  title.dispatchEvent(new Event('input'))
  drawer().querySelector('[data-test=ind-save]').click()
  await flushPromises()
  expect(db.get('indicators', 'expert:conduct:10').title).toBe('มีวินัยและการรักษาวินัย (แก้)')
  expect(db.get('indicators', 'none:conduct:10').title).toBe('มีวินัยและการรักษาวินัย')
})

test('copying a set copies its groups too', async () => {
  const { db } = await mountPage({ route: '/login' })
  const src = await api.hr.listGroups('professional')
  await api.hr.saveGroups('professional', src.map((g) => (g.kind === 'standard' ? { ...g, fullScore: 50, name: 'ตอนที่ 1 (ปรับ)' } : g.kind === 'challenge' ? { ...g, fullScore: 30 } : g)))
  db.find('indicators', (i) => i.standing === 'senior_professional').forEach((i) => db.remove('indicators', i.id))
  await api.hr.copyIndicatorSet('professional', 'senior_professional')
  const copied = await api.hr.listGroups('senior_professional')
  expect(copied.map((g) => [g.id, g.name, g.fullScore])).toEqual([
    ['senior_professional:g:standard', 'ตอนที่ 1 (ปรับ)', 50],
    ['senior_professional:g:challenge', 'ประเด็นท้าทาย', 30],
    ['senior_professional:g:assigned', 'การมีส่วนร่วมในการพัฒนาการศึกษา', 10],
    ['senior_professional:g:conduct', 'วินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ', 10],
  ])
})

test('[Review Focus 1] editing groups never changes a PA that already exists', async () => {
  const { db } = await mountPage({ route: '/login' })
  const ev = db.get('salaryEvaluations', 'se-u-t01-2569-2')
  const pa = db.get('paAgreements', ev.paId)
  const before = scoreSheet(pa, ev.self).total
  const groups = await api.hr.listGroups(pa.standing)
  await api.hr.saveGroups(pa.standing, groups.map((g) => (g.kind === 'standard' ? { ...g, fullScore: 40 } : g.kind === 'conduct' ? { ...g, fullScore: 30 } : g)))
  const after = db.get('paAgreements', ev.paId)
  expect(after.groups.find((g) => g.kind === 'standard').fullScore).toBe(60)
  expect(scoreSheet(after, ev.self).total).toBe(before)
})

test('the API refuses group sets that do not total 100', async () => {
  await mountPage({ route: '/login' })
  const groups = await api.hr.listGroups('none')
  await expect(api.hr.saveGroups('none', groups.map((g) => (g.kind === 'assigned' ? { ...g, fullScore: 11 } : g)))).rejects.toMatchObject({ code: 'VALIDATION', message: 'ทุกหมวดต้องรวมกันได้ 100 ก่อนบันทึก' })
})

test('copy onto a standing that already has a set is refused', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.copyIndicatorSet('none', 'professional')).rejects.toMatchObject({ code: 'CONFLICT' })
})
