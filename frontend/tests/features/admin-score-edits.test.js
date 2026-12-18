import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import { averageScores, round2 } from '@/domain/scoring'
import { scoresOf } from '@/domain/score-sheet'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const A = 'as-se-u-t01-2569-2-u-dep1'
const c3One = (db) => `${db.get('users', 'u-t01').standing}:conduct:1`
const fmt = (n) => n.toFixed(2)

test('preview of component 3 item 1: 3 → 4 for the academic deputy: +0.25 for that evaluator, new average, grade unchanged', async () => {
  const { db } = await mountPage({ route: '/login' })
  const board = await api.admin.getScoreBoard('2569-2', 'u-t01')
  expect(board.average.total).toBe(85.71)
  const p = await api.admin.previewScoreEdit({ assignmentId: A, itemRef: `c3:${c3One(db)}`, newValue: 4 })
  expect(p.oldValue).toBe(3)
  expect(round2(p.evaluatorTotal.after - p.evaluatorTotal.before)).toBe(0.25)
  const ev = db.get('salaryEvaluations', 'se-u-t01-2569-2')
  const pa = db.get('paAgreements', ev.paId)
  const all = db.find('assignments', (a) => a.evaluationId === ev.id && a.status === 'confirmed').map((a) => {
    const s = structuredClone(a.scores)
    if (a.id === A) s.c3[c3One(db)].level = 4
    return scoresOf(pa, s)
  })
  expect(p.finalTotal.after).toBe(averageScores(all).total)
  expect(p.grade.after).toBe('ดีมาก')
})

test('saving without a reason shows the error under the field and saves nothing', async () => {
  const { wrapper, db } = await mountPage({ route: '/admin/score-edits?round=2569-2&teacher=u-t01', accountKey: 'admin', twoFactor: true })
  await flushPromises()
  expect(wrapper.find('[data-test=board-total]').text()).toContain('85.71')
  const row = wrapper.findAll('[data-test=score-board] tbody tr').find((r) => r.text().includes('รองฯ วิชาการ สมมติ'))
  await row.find('[data-test=edit-scores]').trigger('click')
  await flushPromises()
  await wrapper.find('select[data-test=edit-item]').setValue(`c3:${c3One(db)}`)
  await wrapper.find('select[data-test=edit-new]').setValue('4')
  await flushPromises()
  const expected = (await api.admin.previewScoreEdit({ assignmentId: A, itemRef: `c3:${c3One(db)}`, newValue: 4 })).finalTotal.after
  expect(wrapper.find('[data-test=edit-preview]').text()).toContain(fmt(expected))
  await wrapper.find('[data-test=edit-save]').trigger('click')
  await flushPromises()
  expect(wrapper.find('[data-test=reason-error]').text()).toBe('กรอกเหตุผลก่อนบันทึก')
  expect(db.get('assignments', A).scores.c3[c3One(db)].level).toBe(3)
})

test('a level outside the scale is refused', async () => {
  const { db } = await mountPage({ route: '/login' })
  await expect(api.admin.saveScoreEdit({ assignmentId: A, itemRef: `c3:${c3One(db)}`, newValue: 6, reason: 'ทดสอบ' })).rejects.toMatchObject({ code: 'VALIDATION' })
  await expect(api.admin.saveScoreEdit({ assignmentId: A, itemRef: `c3:${c3One(db)}`, newValue: 4, reason: '   ' })).rejects.toMatchObject({ message: 'กรอกเหตุผลก่อนบันทึก' })
})

test('a saved edit becomes the first history row with the admin name and 3 → 4', async () => {
  const { wrapper, db } = await mountPage({ route: '/admin/score-edits?round=2569-2&teacher=u-t01', accountKey: 'admin', twoFactor: true })
  await flushPromises()
  const row = wrapper.findAll('[data-test=score-board] tbody tr').find((r) => r.text().includes('รองฯ วิชาการ สมมติ'))
  await row.find('[data-test=edit-scores]').trigger('click')
  await flushPromises()
  const expected = (await api.admin.previewScoreEdit({ assignmentId: A, itemRef: `c3:${c3One(db)}`, newValue: 4 })).finalTotal.after
  await wrapper.find('select[data-test=edit-item]').setValue(`c3:${c3One(db)}`)
  await wrapper.find('select[data-test=edit-new]').setValue('4')
  await wrapper.find('textarea[data-test=edit-reason]').setValue('ผู้ประเมินแจ้งแก้เป็นลายลักษณ์อักษร')
  await wrapper.find('[data-test=edit-save]').trigger('click')
  await flushPromises()
  expect(db.get('assignments', A).scores.c3[c3One(db)].level).toBe(4)
  const first = wrapper.findAll('[data-test=edit-log] tbody tr')[0].text()
  expect(first).toContain('แอดมินสมมติ')
  expect(first).toContain('3 → 4')
  expect(first).toContain('ครูสมมติ ก.')
  expect(wrapper.find('[data-test=board-total]').text()).toContain(fmt(expected))
})

test('[Review Focus 5] an evaluator giving the challenge 4/2/2 scores 15 on that part', async () => {
  const { db } = await mountPage({ route: '/login' })
  const a = db.get('assignments', A)
  const pa = db.get('paAgreements', db.get('salaryEvaluations', a.evaluationId).paId)
  const ch = pa.indicators.filter((i) => i.part === 'challenge')
  const c1 = { ...a.scores.c1 }
  ch.forEach((i, k) => { c1[i.id] = { ...c1[i.id], level: [4, 2, 2][k] } })
  db.update('assignments', A, { scores: { ...a.scores, c1 } })
  const board = await api.admin.getScoreBoard('2569-2', 'u-t01')
  expect(board.rows.find((r) => r.assignmentId === A).scores.c1Part2).toBe(15)
})
