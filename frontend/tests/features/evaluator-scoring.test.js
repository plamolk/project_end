import { test, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { completeAssignment } from '../helpers/completeAssignment'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const CASE = 'as-se-u-t04-2570-1-u-dir'
const SIG = 'data:image/png;base64,AAAA'

const pick = async (wrapper, level) => {
  await wrapper.find(`[data-test=eval-level] input[type=radio][value="${level}"]`).trigger('change')
  await flushPromises()
}

test('first score locks the teacher self-assessment', async () => {
  const { wrapper, db } = await mountPage({ route: `/evaluate/${CASE}/ind-1.1`, accountKey: 'director' })
  await flushPromises()
  expect(wrapper.text()).toContain('ครูสมมติ ง.')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await pick(wrapper, 3)
  vi.advanceTimersByTime(1000)
  vi.useRealTimers()
  await flushPromises()
  expect(db.get('assignments', CASE).status).toBe('draft')
  const salary = await api.teacher.getSalary('u-t04', '2570-1')
  expect(salary.lockReason).toBe('started')
})

test('shows the gap between the evaluator level and the teacher self level', async () => {
  const { wrapper, db } = await mountPage({ route: `/evaluate/${CASE}/ind-3.3`, accountKey: 'director' })
  await flushPromises()
  const ev = db.get('salaryEvaluations', 'se-u-t04-2570-1')
  const pa = db.get('paAgreements', ev.paId)
  const id = pa.indicators.find((i) => i.part === 'standard' && i.code === '3.3').id
  expect(ev.self.c1[id].level).toBe(4)
  expect(wrapper.text()).toContain('ครูให้ตนเอง')
  await pick(wrapper, 3)
  expect(wrapper.text()).toContain('ต่างจากที่ครูให้ตนเอง 1 ระดับ')
})

test('summary stays locked until every item is scored', async () => {
  const { wrapper } = await mountPage({ route: `/evaluate/${CASE}/summary`, accountKey: 'director' })
  await flushPromises()
  const item = wrapper.findAll('[data-test=md-item]').find((b) => b.text().includes('สรุปและยืนยัน'))
  expect(item.text()).toContain('ยังไม่เปิด')
  expect(wrapper.text()).toContain('ยังให้คะแนนไม่ครบ ขาดอีก 29 ข้อ')
  expect(wrapper.find('[data-test=confirm-result]').exists()).toBe(false)
})

test('[Review Focus 3] complete case is confirmed once and becomes read-only', async () => {
  const { wrapper, db } = await mountPage({
    route: `/evaluate/${CASE}/summary`,
    accountKey: 'director',
    beforeMount: ({ db }) => { completeAssignment(db, CASE); db.update('users', 'u-dir', { signatureUrl: SIG }) },
  })
  await flushPromises()
  expect(wrapper.find('[data-test=summary-total]').text()).toMatch(/\d+\.\d{2}/)
  const spy = vi.spyOn(api.evaluator, 'confirm')
  await wrapper.find('[data-test=confirm-result]').trigger('click')
  await flushPromises()
  expect(document.body.textContent).toContain('ยืนยันแล้วแก้เองไม่ได้ แอดมินเท่านั้นที่แก้ได้')
  const accept = document.body.querySelector('.p-confirmdialog-accept-button')
  accept.click()
  accept.click()
  await flushPromises()
  expect(spy).toHaveBeenCalledTimes(1)
  expect(db.get('assignments', CASE).status).toBe('confirmed')
  expect(wrapper.text()).toContain('แอดมินเท่านั้นที่แก้ไขได้')
  spy.mockRestore()
})

test('confirm without a signature is refused', async () => {
  const { db } = await mountPage({ route: '/login', beforeMount: ({ db }) => completeAssignment(db, CASE) })
  await expect(api.evaluator.confirm(CASE, { summaryComment: '', signatureUrl: '' })).rejects.toMatchObject({ code: 'VALIDATION' })
  expect(db.get('assignments', CASE).status).toBe('draft')
})

test('last confirmation completes the evaluation and notifies the teacher', async () => {
  const { db } = await mountPage({
    route: '/login',
    beforeMount: ({ db }) => {
      for (const a of db.find('assignments', (x) => x.evaluationId === 'se-u-t04-2570-1')) completeAssignment(db, a.id)
    },
  })
  for (const a of db.find('assignments', (x) => x.evaluationId === 'se-u-t04-2570-1')) await api.evaluator.confirm(a.id, { summaryComment: '', signatureUrl: SIG })
  expect(db.get('salaryEvaluations', 'se-u-t04-2570-1').status).toBe('completed')
  expect(db.find('notifications', (n) => n.userId === 'u-t04').some((n) => n.text.includes('ประเมินครบ'))).toBe(true)
})

test("external evaluator opening someone else's case lands on 403", async () => {
  const { router, wrapper } = await mountPage({ route: `/evaluate/${CASE}`, accountKey: 'external' })
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/403')
  expect(wrapper.text()).toContain('ไม่มีสิทธิ์เข้าหน้านี้')
})

test('[Review Focus 5] switching straight to another case saves the pending change to the right case', async () => {
  const { wrapper, router, db } = await mountPage({ route: `/evaluate/${CASE}/ind-1.1`, accountKey: 'director' })
  await flushPromises()
  const OTHER = 'as-se-u-t06-2570-1-u-dir'
  const ev = db.get('salaryEvaluations', 'se-u-t04-2570-1')
  const id = db.get('paAgreements', ev.paId).indicators.find((i) => i.part === 'standard' && i.code === '1.1').id
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await pick(wrapper, 2)
  await router.push(`/evaluate/${OTHER}/ind-1.1`)
  vi.advanceTimersByTime(1500)
  vi.useRealTimers()
  await flushPromises()
  expect(db.get('assignments', CASE).scores.c1[id]?.level).toBe(2)
  expect(db.get('assignments', OTHER).status).toBe('pending')
})

test('[Review Focus 3] removing the only secretary blocks the case at once', async () => {
  await mountPage({ route: '/login' })
  await api.hr.removeEvaluator('as-se-u-t04-2570-1-u-dep1')
  const blocked = { code: 'FORBIDDEN', message: 'กรรมการของครูคนนี้ยังไม่ครบ 3 บทบาท' }
  await expect(api.evaluator.getCase('u-dir', CASE)).rejects.toMatchObject(blocked)
  await expect(api.evaluator.saveScores(CASE, { scores: { c1: {}, c2: {}, c3: {} } })).rejects.toMatchObject(blocked)
  await expect(api.evaluator.confirm(CASE, { signatureUrl: 'data:image/png;base64,x' })).rejects.toMatchObject(blocked)
})

test('pending counts skip incomplete committees', async () => {
  await mountPage({ route: '/login' })
  const before = (await api.auth.pendingCounts('u-dir')).evaluator
  await api.hr.removeEvaluator('as-se-u-t04-2570-1-u-dep1')
  expect((await api.auth.pendingCounts('u-dir')).evaluator).toBe(before - 1)
})
