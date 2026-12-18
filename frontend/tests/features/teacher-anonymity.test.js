import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

// อาจารย์ 18 ธ.ค.: ในระบบ ครูเห็นเฉพาะคะแนนเฉลี่ยและความเห็น ไม่ระบุชื่อกรรมการ
beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

const committeeNames = (db, evaluationId) => db.find('assignments', (a) => a.evaluationId === evaluationId).map((a) => db.get('users', a.evaluatorId).name)
function expectAnonymous(payload, names) {
  const json = JSON.stringify(payload)
  for (const n of names) expect(json).not.toContain(n)
  for (const bit of ['u-dir', 'u-dep', 'evaluatorName', 'evaluatorId', '"role"', 'evaluatorIndex']) expect(json).not.toContain(bit)
}

test('[Review Focus 4] teacher payloads carry no committee names, ids or per-person scores', async () => {
  const { db } = await mountPage({ route: '/login' })
  const names = committeeNames(db, 'se-u-t01-2569-2')
  expect(names.length).toBe(6)
  expectAnonymous(await api.teacher.getSummary('u-t01', '2569-2'), names)
  // ชื่อผู้อำนวยการในฐานะผู้เห็นชอบ PA1 เป็นส่วนของแบบ PA1 เอง (README 6.6) ไม่ใช่ข้อมูลกรรมการ
  const { signerName, pa: { approverName, ...pa }, ...ctx } = await api.teacher.getPa('u-t01', 2569)
  expect(signerName).toBe('ผู้อำนวยการสมมติ')
  expectAnonymous({ ...ctx, pa }, names)
  expectAnonymous(await api.publicApi.getShare('demo-public'), names)
  const summary = await api.teacher.getSummary('u-t01', '2569-2')
  expect(summary.itemComments.length).toBeGreaterThan(0)
  expect(Object.keys(summary.itemComments[0]).sort()).toEqual(['itemLabel', 'text'])
  expect(Object.keys(summary.comments[0])).toEqual(['text'])
})

test('PA text lock still works without the committee list', async () => {
  const { wrapper } = await mountPage({ route: '/me/pa/2570', accountKey: 'teacher-c' })
  await flushPromises()
  const ctx = await api.teacher.getPa('u-t03', 2570)
  expect(ctx.round1Started).toBe(true)
  expect('round1Assignments' in ctx).toBe(false)
  expect(wrapper.text()).toContain('ข้อตกลงล็อกแล้ว')
})

test('comments are ordered by text, not by role', async () => {
  await mountPage({ route: '/login' })
  const { comments } = await api.teacher.getSummary('u-t01', '2569-2')
  const texts = comments.map((c) => c.text)
  expect(texts).toEqual([...texts].sort((a, b) => a.localeCompare(b, 'th')))
})
