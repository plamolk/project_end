import { test, expect, beforeEach } from 'vitest'
import { resetMockDbForTests, getMockDb } from '@/api/mock/store'
import { setMockLatency, setMockFailureRate } from '@/api/mock/latency'
import api from '@/api'
import { buildPaDoc, buildSelfDoc } from '@/domain/documents'

beforeEach(() => {
  setMockLatency(0)
  setMockFailureRate(0)
  resetMockDbForTests()
})

test('getDocuments for teacher-a 2569-2 returns PA 2569, signer and self', async () => {
  const docs = await api.teacher.getDocuments('u-t01', { roundId: '2569-2' })
  expect(docs.teacher.name).toBe('ครูสมมติ ก.')
  expect(docs.teacher.standingLabel).toBe('ครูชำนาญการ')
  expect(docs.college).toBe('วิทยาลัยพณิชยการบางนา')
  expect(docs.pa.fiscalYear).toBe(2569)
  expect(docs.signerName).toBe('ผู้อำนวยการสมมติ')
  expect(docs.round.id).toBe('2569-2')
  expect(docs.self.evaluation.roundId).toBe('2569-2')
  expect(docs.self.c3Items).toHaveLength(10)
})

test('buildSelfDoc totals equal the summary self total', async () => {
  const docs = await api.teacher.getDocuments('u-t01', { roundId: '2569-2' })
  const doc = buildSelfDoc(docs.pa, docs.self.evaluation, docs.self.c3Items)
  expect(doc.scores.total).toBe(92)
  expect(doc.part1).toHaveLength(15)
  expect(doc.challenge).toHaveLength(3)
  expect(doc.c3).toHaveLength(10)
  expect(doc.part1[0]).toMatchObject({ code: '1.1', title: 'สร้างและหรือพัฒนาหลักสูตร', max: 4 })
})

test('self is null when PA1 is not submitted', async () => {
  const db = getMockDb()
  const pa = db.find('paAgreements', (p) => p.userId === 'u-t01' && p.fiscalYear === 2570)[0]
  db.update('paAgreements', pa.id, { status: 'draft' })
  const docs = await api.teacher.getDocuments('u-t01', { fiscalYear: 2570 })
  expect(docs.pa.fiscalYear).toBe(2570)
  expect(docs.self).toBeNull()
})

test('buildPaDoc groups workload by 4 categories and standards by 3 areas', async () => {
  const docs = await api.teacher.getDocuments('u-t01', { roundId: '2569-2' })
  const doc = buildPaDoc(docs.pa)
  expect(doc.semesters).toHaveLength(1)
  expect(doc.semesters[0].workload).toHaveLength(4)
  expect(doc.areas.map((a) => a.indicators.length)).toEqual([8, 4, 3])
  const sum = docs.pa.workload.reduce((n, r) => n + Number(r.hours || 0), 0)
  expect(doc.semesters[0].totalHours).toBe(sum)
  expect(doc.areas[0].title).toBe('ด้านที่ 1 การจัดการเรียนรู้')
})

// ---------- Final review fixes ----------
test('[review] workload is grouped per semester with its own total', async () => {
  const docs = await api.teacher.getDocuments('u-t01', { roundId: '2569-2' })
  const [sem1, sem2] = ['2/2568', '1/2569']
  const first = docs.pa.workload.filter((r) => r.semester === sem1)
  const pa = { ...docs.pa, workload: [...first, ...first.map((r) => ({ ...r, id: `${r.id}-b`, semester: sem2 }))] }
  const doc = buildPaDoc(pa)
  expect(doc.semesters.map((s) => s.semester)).toEqual([sem1, sem2])
  const one = first.reduce((n, r) => n + Number(r.hours || 0), 0)
  expect(doc.semesters.map((s) => s.totalHours)).toEqual([one, one])
})

test('[review] self-assessment evidence stops at the round submit time', async () => {
  const docs = await api.teacher.getDocuments('u-t01', { roundId: '2569-1' })
  const pa = JSON.parse(JSON.stringify(docs.pa))
  const late = { id: 'late-1', kind: 'file', name: 'หลักฐานหลังส่ง.pdf', url: '', mime: 'application/pdf', addedAt: '2099-01-01T00:00:00Z' }
  pa.entries[0].evidence = [...(pa.entries[0].evidence || []), late]
  const doc = buildSelfDoc(pa, docs.self.evaluation, docs.self.c3Items)
  expect(doc.evidence.some((e) => e.id === 'late-1')).toBe(false)
  expect(buildPaDoc(pa).evidence.some((e) => e.id === 'late-1')).toBe(true)
})

test('[review] print rules repeat the sample label on every printed page', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const css = readFileSync(resolve(process.cwd(), 'src/styles/base.css'), 'utf8')
  expect(css).toMatch(/@bottom-left\s*\{[^}]*ตัวอย่าง ยังไม่ใช่แบบฟอร์มทางการ/)
})
