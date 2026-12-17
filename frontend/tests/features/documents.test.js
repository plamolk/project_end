import { test, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { resetMockDbForTests } from '@/api/mock/store'
import { setMockLatency, setMockFailureRate } from '@/api/mock/latency'
import api from '@/api'
import PaDocument from '@/features/teacher/documents/PaDocument.vue'
import SelfDocument from '@/features/teacher/documents/SelfDocument.vue'

const SAMPLE = 'ตัวอย่าง ยังไม่ใช่แบบฟอร์มทางการ'
const options = (extra = {}) => ({ coverDate: '2026-03-31', attachEvidence: true, ...extra })
const clone = (v) => JSON.parse(JSON.stringify(v))

beforeEach(() => {
  setMockLatency(0)
  setMockFailureRate(0)
  resetMockDbForTests()
})

const docsFor = (roundId = '2569-2') => api.teacher.getDocuments('u-t01', { roundId })

test('PA document shows cover, all 15 indicators and the sample label on every sheet', async () => {
  const docs = await docsFor()
  const w = mount(PaDocument, { props: { docs, options: options() } })
  const text = w.text()
  expect(text).toContain('ครูสมมติ ก.')
  expect(text).toContain('ปีงบประมาณ 2569')
  expect(text).toContain('ออกแบบการจัดการเรียนรู้')
  expect(text).toContain('นำความรู้ ความสามารถ ทักษะที่ได้จากการพัฒนาตนเองและวิชาชีพมาใช้')
  expect(text).toContain('ผู้อำนวยการสมมติ')
  expect(text).toContain('31 มีนาคม 2569')
  const sheets = w.findAll('[data-test=doc-sheet]')
  expect(sheets.length).toBeGreaterThan(3)
  for (const s of sheets) expect(s.text()).toContain(SAMPLE)
  expect(text).not.toMatch(/บัตรประชาชน|เงินเดือน \d/)
})

test('PA document part 2 shows the expected-level paragraph', async () => {
  const docs = await docsFor()
  const w = mount(PaDocument, { props: { docs, options: options() } })
  expect(w.find('[data-test=pa-expected-level]').text()).toContain('ตำแหน่งครู วิทยฐานะครูชำนาญการ ต้องแสดงให้เห็นถึงระดับการปฏิบัติที่คาดหวัง')
})

test('appendix appears only with attachEvidence', async () => {
  const docs = await docsFor()
  expect(mount(PaDocument, { props: { docs, options: options({ attachEvidence: true }) } }).text()).toContain('ภาคผนวก')
  expect(mount(PaDocument, { props: { docs, options: options({ attachEvidence: false }) } }).text()).not.toContain('ภาคผนวก')
})

test('empty PA entries render ยังไม่ได้กรอก', async () => {
  const docs = clone(await docsFor())
  const target = docs.pa.indicators.find((i) => i.part === 'standard' && i.code === '1.2')
  docs.pa.entries = docs.pa.entries.filter((e) => e.indicatorId !== target.id)
  docs.pa.challenge = { title: '', problem: '', method: '', expectedQuantitative: '', expectedQualitative: '', evidence: [] }
  const w = mount(PaDocument, { props: { docs, options: options() } })
  expect(w.find('[data-test=pa-indicator-1\\.2]').text()).toContain('ยังไม่ได้กรอก')
  expect(w.find('[data-test=pa-challenge]').text()).toContain('ยังไม่ได้กรอก')
})

test('self document totals and unrated levels', async () => {
  const docs = clone(await docsFor())
  const w = mount(SelfDocument, { props: { docs, options: options() } })
  expect(w.find('[data-test=self-total]').text()).toContain('92.00')
  expect(w.text()).toContain('/ 100')
  expect(w.text()).not.toContain('ผู้ประเมิน')
  for (const s of w.findAll('[data-test=doc-sheet]')) expect(s.text()).toContain(SAMPLE)

  const first = docs.self.c3Items[0]
  docs.self.evaluation.self.c3[first.id] = { ...docs.self.evaluation.self.c3[first.id], level: null }
  const w2 = mount(SelfDocument, { props: { docs, options: options() } })
  expect(w2.find('[data-test=c3-row-1]').text()).toContain('—')
})

test('evidence without url renders as text, no img', async () => {
  const docs = clone(await docsFor())
  docs.pa.entries = docs.pa.entries.map((e) => ({ ...e, evidence: [] }))
  docs.pa.challenge.evidence = [
    { id: 'x1', kind: 'link', name: 'ลิงก์ผลงาน', url: 'https://example.ac.th/x', mime: '' },
    { id: 'x2', kind: 'file', name: 'a.jpg', url: '', mime: 'image/jpeg' },
  ]
  const w = mount(PaDocument, { props: { docs, options: options() } })
  expect(w.findAll('img.evidence-img')).toHaveLength(0)
  expect(w.text()).toContain('https://example.ac.th/x')
  expect(w.text()).toContain('a.jpg')
})

// ---------- Task 3: แผงส่งออก + พิมพ์ ----------
import { h } from 'vue'
import { vi, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import DocumentExport from '@/features/teacher/documents/DocumentExport.vue'

const host = (props) => ({ render: () => h(DocumentExport, props) })
afterEach(() => vi.restoreAllMocks())

test('export panel previews the chosen document and prints it', async () => {
  let rootHadDoc = false
  const spy = vi.spyOn(window, 'print').mockImplementation(() => { rootHadDoc = !!document.querySelector('.print-root [data-test=doc-pa]') })
  const { wrapper } = await mountPage({ accountKey: 'teacher-a', component: host({ types: ['pa', 'self'], roundId: '2569-2' }) })
  await flushPromises()
  expect(wrapper.find('.doc-preview [data-test=doc-pa]').exists()).toBe(true)
  await wrapper.find('[data-test=print-doc]').trigger('click')
  await flushPromises()
  expect(spy).toHaveBeenCalledTimes(1)
  expect(rootHadDoc).toBe(true)
  wrapper.unmount()
})

test('switching to self-assessment previews it', async () => {
  const { wrapper } = await mountPage({ accountKey: 'teacher-a', component: host({ types: ['pa', 'self'], roundId: '2569-2' }) })
  await flushPromises()
  await wrapper.find('input[value=self]').setValue(true)
  expect(wrapper.find('.doc-preview [data-test=doc-self]').exists()).toBe(true)
  expect(wrapper.find('.doc-preview [data-test=doc-pa]').exists()).toBe(false)
  wrapper.unmount()
})

test('print root is removed after afterprint', async () => {
  vi.spyOn(window, 'print').mockImplementation(() => {})
  const { wrapper } = await mountPage({ accountKey: 'teacher-a', component: host({ types: ['pa'], roundId: '2569-2' }) })
  await flushPromises()
  await wrapper.find('[data-test=print-doc]').trigger('click')
  await flushPromises()
  window.dispatchEvent(new Event('afterprint'))
  await flushPromises()
  expect(document.querySelector('.print-root')).toBeNull()
  expect(document.body.classList.contains('is-printing')).toBe(false)
  wrapper.unmount()
})

test('self option disabled with message when PA1 not submitted', async () => {
  const { wrapper } = await mountPage({
    accountKey: 'teacher-a',
    component: host({ types: ['pa', 'self'], fiscalYear: 2570 }),
    beforeMount: ({ db }) => {
      const pa = db.find('paAgreements', (p) => p.userId === 'u-t01' && p.fiscalYear === 2570)[0]
      db.update('paAgreements', pa.id, { status: 'draft' })
    },
  })
  await flushPromises()
  expect(wrapper.find('input[value=self]').attributes('disabled')).toBeDefined()
  expect(wrapper.find('[data-test=self-unavailable]').exists()).toBe(true)
  wrapper.unmount()
})

test('[review] position is shown once, not "ครู ครู"', async () => {
  const docs = await docsFor()
  for (const C of [PaDocument, SelfDocument]) {
    const text = mount(C, { props: { docs, options: options() } }).text()
    expect(text).toContain('ครูชำนาญการ')
    expect(text).not.toMatch(/ครู\s+ครู/)
  }
})

test('[review] blocked print shows a message and closes the print root', async () => {
  vi.spyOn(window, 'print').mockImplementation(() => {})
  const { wrapper } = await mountPage({ accountKey: 'teacher-a', component: host({ types: ['pa'], roundId: '2569-2' }) })
  await flushPromises()
  await wrapper.find('[data-test=print-doc]').trigger('click')
  await new Promise((r) => setTimeout(r, 1300))
  await flushPromises()
  expect(wrapper.find('[data-test=print-blocked]').exists()).toBe(true)
  expect(document.querySelector('.print-root')).toBeNull()
  wrapper.unmount()
})

test('[review] working print (beforeprint fires) shows no blocked message', async () => {
  vi.spyOn(window, 'print').mockImplementation(() => { window.dispatchEvent(new Event('beforeprint')) })
  const { wrapper } = await mountPage({ accountKey: 'teacher-a', component: host({ types: ['pa'], roundId: '2569-2' }) })
  await flushPromises()
  await wrapper.find('[data-test=print-doc]').trigger('click')
  await new Promise((r) => setTimeout(r, 1300))
  await flushPromises()
  expect(wrapper.find('[data-test=print-blocked]').exists()).toBe(false)
  wrapper.unmount()
})
