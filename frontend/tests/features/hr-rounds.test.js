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

test('drawer adds the external evaluator to teacher-a', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  const row = rows(wrapper).find((r) => r.text().includes('ครูสมมติ ก.'))
  await row.find('[data-test=manage-evaluators]').trigger('click')
  await flushPromises()
  const drawer = document.body.querySelector('[data-test=evaluator-drawer]')
  expect(drawer.textContent).toContain('ผู้อำนวยการสมมติ')
  const select = drawer.querySelector('select[data-test=candidate-select]')
  select.value = 'u-ext'
  select.dispatchEvent(new Event('change'))
  await flushPromises()
  drawer.querySelector('[data-test=add-evaluator]').click()
  await flushPromises()
  expect(document.body.querySelector('[data-test=evaluator-drawer]').textContent).toContain('ผู้ทรงคุณวุฒิสมมติ')
  expect(db.find('assignments', (a) => a.evaluationId === 'se-u-t01-2570-1' && a.evaluatorId === 'u-ext')).toHaveLength(1)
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

test('after closing, a new round snapshots supervisors except the teacher themself', async () => {
  const { db } = await mountPage({ route: '/login' })
  await api.hr.closeRound('2570-1')
  const round = await api.hr.openRound({ fiscalYear: 2570, number: 2, teacherDeadline: '2027-09-30', evaluatorDeadline: '2027-10-15', standings: ['none', 'professional'] })
  expect(round.id).toBe('2570-2')
  const ev = db.find('salaryEvaluations', (e) => e.userId === 'u-t05' && e.roundId === '2570-2')[0]
  const evaluators = db.find('assignments', (a) => a.evaluationId === ev.id).map((a) => a.evaluatorId)
  expect(evaluators).not.toContain('u-t05')
  expect(evaluators).toHaveLength(5)
  const ev1 = db.find('salaryEvaluations', (e) => e.userId === 'u-t01' && e.roundId === '2570-2')[0]
  expect(db.find('assignments', (a) => a.evaluationId === ev1.id).map((a) => a.evaluatorId)).toContain('u-t05')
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
  // ค.: ผอ. และรองฯ วิชาการยืนยันแล้ว · ที่เหลือยังไม่เริ่มหรือร่าง
  const all = db.find('assignments', (a) => a.evaluationId === 'se-u-t03-2570-1')
  for (const a of all) if (a.status === 'draft') db.update('assignments', a.id, { status: 'pending' })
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
  document.body.querySelector('[data-test=evaluator-drawer] [data-test=remove-evaluator]').click()
  await flushPromises()
  expect(db.find('assignments', (a) => a.evaluationId === 'se-u-t04-2570-1')).toHaveLength(before)
  expect(document.body.textContent).toContain('ลบผู้ประเมิน')
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  expect(db.find('assignments', (a) => a.evaluationId === 'se-u-t04-2570-1')).toHaveLength(before - 1)
})
