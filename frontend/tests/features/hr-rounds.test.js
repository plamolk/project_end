import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const rows = (wrapper) => wrapper.findAll('[data-test=tracking] tbody tr')

test('overview counts 14 teachers and filters by department', async () => {
  const { wrapper } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.find('[data-test=count-teachers]').text()).toContain('14')
  expect(rows(wrapper)).toHaveLength(14)
  await wrapper.find('select[data-test=dept-filter]').setValue('d-it')
  await flushPromises()
  expect(rows(wrapper).length).toBeLessThan(14)
  expect(rows(wrapper).length).toBeGreaterThan(0)
  expect(rows(wrapper).every((r) => r.text().includes('เทคโนโลยีสารสนเทศ'))).toBe(true)
})

const drawer = () => document.body.querySelector('[data-test=committee-drawer]')
async function openDrawer(wrapper, name) {
  const row = rows(wrapper).find((r) => r.text().includes(name))
  await row.find('[data-test=manage-evaluators]').trigger('click')
  await flushPromises()
  return drawer()
}
async function pickAndClick(selectSel, value, buttonSel) {
  const select = drawer().querySelector(selectSel)
  select.value = value
  select.dispatchEvent(new Event('change'))
  await flushPromises()
  drawer().querySelector(buttonSel).click()
  await flushPromises()
}

test('drawer adds the external evaluator to teacher-a', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  const d = await openDrawer(wrapper, 'ครูสมมติ ก.')
  expect(d.querySelector('[data-test=role-chair]').textContent).toContain('ประธาน')
  expect(d.querySelector('[data-test=role-chair]').textContent).toContain('ผู้อำนวยการสมมติ')
  await pickAndClick('select[data-test=candidate-select]', 'u-ext', '[data-test=add-evaluator]')
  expect(drawer().textContent).toContain('ผู้ทรงคุณวุฒิสมมติ')
  const added = db.find('assignments', (a) => a.evaluationId === 'se-u-t01-2570-1' && a.evaluatorId === 'u-ext')
  expect(added).toHaveLength(1)
  expect(added[0].role).toBe('member')
})

test('incomplete committee shows a badge and the filter lists u-t09 and u-t12', async () => {
  const { wrapper } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  await wrapper.find('select[data-test=status-filter]').setValue('committee')
  await flushPromises()
  const names = rows(wrapper).map((r) => r.text())
  expect(names).toHaveLength(2)
  expect(names.some((t) => t.includes('ครูสมมติ ฌ.'))).toBe(true)
  expect(names.some((t) => t.includes('ครูสมมติ ฏ.'))).toBe(true)
  expect(rows(wrapper).every((r) => r.find('[data-test=committee-incomplete]').exists())).toBe(true)
})

test('assigning a secretary and a member completes the committee', async () => {
  const { wrapper } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  const d = await openDrawer(wrapper, 'ครูสมมติ ฌ.')
  expect(d.querySelector('[data-test=committee-status]').textContent).toContain('กรรมการยังไม่ครบ')
  await pickAndClick('select[data-test=assign-select-secretary]', 'u-dep1', '[data-test=assign-secretary]')
  await pickAndClick('select[data-test=candidate-select]', 'u-dep2', '[data-test=add-evaluator]')
  expect(drawer().querySelector('[data-test=committee-status]').textContent).toContain('ครบ 3 บทบาทแล้ว')
  expect(drawer().querySelector('[data-test=role-secretary]').textContent).toContain('รองฯ วิชาการ สมมติ')
})

test('a filled chair slot cannot be added twice', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.addEvaluator('se-u-t04-2570-1', 'u-dep3', 'chair')).rejects.toMatchObject({ message: 'มีประธานแล้ว ใช้ปุ่มเปลี่ยนแทน' })
  await expect(api.hr.addEvaluator('se-u-t04-2570-1', 'u-dep3', 'secretary')).rejects.toMatchObject({ message: 'มีเลขานุการแล้ว ใช้ปุ่มเปลี่ยนแทน' })
})

test('replacing a pending chair keeps the role', async () => {
  const { db } = await mountPage({ route: '/login' })
  await api.hr.replaceEvaluator('as-se-u-t09-2570-1-u-dir', 'u-dep3')
  const list = db.find('assignments', (a) => a.evaluationId === 'se-u-t09-2570-1')
  expect(list.map((a) => [a.evaluatorId, a.role])).toEqual([['u-dep3', 'chair']])
  expect(db.all('auditLogs').at(-1)).toMatchObject({ action: 'assignment.replace' })
})

test('a started member cannot be replaced', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.replaceEvaluator('as-se-u-t03-2570-1-u-dir', 'u-dep4')).rejects.toMatchObject({ code: 'CONFLICT', message: 'กรรมการคนนี้เริ่มให้คะแนนแล้ว เปลี่ยนไม่ได้' })
})

test('the same person cannot hold two roles', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.addEvaluator('se-u-t04-2570-1', 'u-dep1', 'member')).rejects.toMatchObject({ message: 'มีกรรมการคนนี้อยู่แล้ว' })
})

test('a teacher cannot be added as their own evaluator', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.addEvaluator('se-u-t01-2570-1', 'u-t01')).rejects.toMatchObject({ message: 'ครูประเมินตนเองในฐานะผู้ประเมินไม่ได้' })
  await expect(api.hr.addEvaluator('se-u-t05-2570-1', 'u-t05')).rejects.toMatchObject({ code: 'VALIDATION' })
})

test('an evaluator who already started cannot be removed', async () => {
  await mountPage({ route: '/login' })
  await expect(api.hr.removeEvaluator('as-se-u-t03-2570-1-u-dir')).rejects.toMatchObject({ code: 'CONFLICT' })
})

test('opening a round while one is open shows a message', async () => {
  const { wrapper } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  await wrapper.find('[data-test=open-round]').trigger('click')
  await flushPromises()
  document.body.querySelector('[data-test=open-round-submit]').click()
  await flushPromises()
  expect(document.body.textContent).toContain('มีรอบที่เปิดอยู่แล้ว')
})

test('a new round never puts the teacher on their own committee', async () => {
  const { db } = await mountPage({ route: '/login' })
  db.update('committeeDefaults', 'default', { directorId: 'u-t05' })
  await api.hr.closeRound('2570-1')
  const round = await api.hr.openRound({ fiscalYear: 2571, number: 1, teacherDeadline: '2027-03-31', evaluatorDeadline: '2027-04-15', standings: ['none', 'professional'] })
  expect(round.id).toBe('2571-1')
  const own = db.find('salaryEvaluations', (e) => e.userId === 'u-t05' && e.roundId === '2571-1')[0]
  expect(db.find('assignments', (a) => a.evaluationId === own.id)).toHaveLength(0)
  const other = db.find('salaryEvaluations', (e) => e.userId === 'u-t01' && e.roundId === '2571-1')[0]
  expect(db.find('assignments', (a) => a.evaluationId === other.id).map((a) => [a.evaluatorId, a.role])).toEqual([['u-t05', 'chair']])
})

test('remind creates notifications for the teachers', async () => {
  const { db } = await mountPage({ route: '/login' })
  const before = db.find('notifications', (n) => n.userId === 'u-t09').length
  await api.hr.remind(['u-t09'])
  expect(db.find('notifications', (n) => n.userId === 'u-t09').length).toBe(before + 1)
})

test('admin sees HR rounds read-only', async () => {
  const { wrapper } = await mountPage({ route: '/hr/rounds', accountKey: 'admin', twoFactor: true })
  await flushPromises()
  expect(wrapper.text()).toContain('แอดมินดูได้อย่างเดียว · งานบุคลากรเป็นผู้แก้')
  expect(wrapper.find('[data-test=open-round]').exists()).toBe(false)
  expect(wrapper.find('[data-test=manage-evaluators]').exists()).toBe(false)
})

test('[final review] removing the last pending evaluator completes the case and notifies the teacher', async () => {
  const { db } = await mountPage({ route: '/login' })
  // ค.: ประธานและเลขานุการยืนยันแล้ว · เพิ่มกรรมการอีกคนที่ยืนยันแล้ว ให้คนที่เหลือยังครบ 3 บทบาทหลังลบคนที่ยังไม่เริ่ม
  const all = db.find('assignments', (a) => a.evaluationId === 'se-u-t03-2570-1')
  for (const a of all) if (a.status === 'draft') db.update('assignments', a.id, { status: 'pending' })
  const extra = await api.hr.addEvaluator('se-u-t03-2570-1', 'u-dep3', 'member')
  db.update('assignments', extra.id, { status: 'confirmed' })
  const pendingOnes = db.find('assignments', (a) => a.evaluationId === 'se-u-t03-2570-1' && a.status === 'pending')
  for (const a of pendingOnes) await api.hr.removeEvaluator(a.id)
  expect(db.get('salaryEvaluations', 'se-u-t03-2570-1').status).toBe('completed')
  expect(db.find('notifications', (n) => n.userId === 'u-t03').some((n) => n.text.includes('ประเมินครบ'))).toBe(true)
})

test('[final review] removing an evaluator asks for confirmation first', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  const row = rows(wrapper).find((r) => r.text().startsWith('ครูสมมติ ง.'))
  await row.find('[data-test=manage-evaluators]').trigger('click')
  await flushPromises()
  const before = db.find('assignments', (a) => a.evaluationId === 'se-u-t04-2570-1').length
  document.body.querySelector('[data-test=committee-drawer] [data-test=remove-evaluator]').click()
  await flushPromises()
  expect(db.find('assignments', (a) => a.evaluationId === 'se-u-t04-2570-1')).toHaveLength(before)
  expect(document.body.textContent).toContain('ลบกรรมการ')
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  expect(db.find('assignments', (a) => a.evaluationId === 'se-u-t04-2570-1')).toHaveLength(before - 1)
})

test('[final review] removing the last member never completes a case whose committee is now incomplete', async () => {
  const { db } = await mountPage({ route: '/login' })
  const id = 'se-u-t04-2570-1'
  for (const a of db.find('assignments', (x) => x.evaluationId === id && x.role !== 'member')) db.update('assignments', a.id, { status: 'confirmed' })
  db.update('salaryEvaluations', id, { status: 'locked' })
  for (const a of db.find('assignments', (x) => x.evaluationId === id && x.role === 'member')) await api.hr.removeEvaluator(a.id)
  expect(db.get('salaryEvaluations', id).status).toBe('locked')
})
