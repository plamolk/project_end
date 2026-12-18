import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const hrLogs = (db) => db.find('auditLogs', (l) => l.actorId === 'u-hr')

// 8.7.7 ประวัติการใช้งานของงานบุคลากรต้องครบ
test('[scope 8.7.7] every HR change is written to the audit log by HR', async () => {
  const { db } = await mountPage({ route: '/login' })
  const before = hrLogs(db).length
  await api.hr.addEvaluator('se-u-t01-2570-1', 'u-ext')
  await api.hr.extendRound('2570-1', { teacherDeadline: '2027-04-07', evaluatorDeadline: '2027-04-22' })
  await api.hr.remind(['u-t09', 'u-t11'])
  await api.hr.saveIndicator({ ...db.get('indicators', 'professional:standard:1.1'), title: 'ชื่อทดสอบ' })
  db.find('indicators', (i) => i.standing === 'senior_professional').forEach((i) => db.remove('indicators', i.id))
  await api.hr.copyIndicatorSet('professional', 'senior_professional')
  await api.hr.deleteIndicator('senior_professional:standard:1.1')
  const groups = await api.hr.listGroups('professional')
  await api.hr.saveGroups('professional', groups.map((g) => (g.kind === 'standard' ? { ...g, fullScore: 55 } : g.kind === 'challenge' ? { ...g, fullScore: 25 } : g)))
  const added = hrLogs(db).slice(before).map((l) => l.action)
  expect(added).toEqual(['assignment.add', 'round.extend', 'remind', 'indicator.update', 'indicator.copy', 'indicator.delete', 'indicator.groups'])
})

test('[scope 8.7.7] admin can filter the log to HR and read what happened', async () => {
  const { wrapper } = await mountPage({ route: '/admin/org', accountKey: 'admin', twoFactor: true, beforeMount: async () => { await api.hr.remind(['u-t09']) } })
  await flushPromises()
  await wrapper.find('select[data-test=audit-actor]').setValue('u-hr')
  await flushPromises()
  expect(wrapper.find('[data-test=audit]').text()).toContain('แจ้งเตือนครู 1 คน')
})

// 8.7.6 (2) กู้คืนข้อมูลจากไฟล์สำรอง
async function openRestoreStep2(wrapper) {
  await wrapper.find('[data-test=restore]').trigger('click')
  await flushPromises()
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
}
function pickFile(name) {
  const input = document.body.querySelector('input[data-test=restore-file]')
  Object.defineProperty(input, 'files', { value: [new File(['x'], name)], configurable: true })
  input.dispatchEvent(new Event('change'))
}
function type(text) {
  const input = document.body.querySelector('input[data-test=restore-typed]')
  input.value = text
  input.dispatchEvent(new Event('input'))
}

test('[scope 8.7.6] restore from a chosen backup file needs the file and the typed word', async () => {
  const { wrapper, db } = await mountPage({ route: '/admin/org', accountKey: 'admin', twoFactor: true })
  await flushPromises()
  await openRestoreStep2(wrapper)
  const fromFile = document.body.querySelector('input[data-test=restore-source-file]')
  fromFile.checked = true
  fromFile.dispatchEvent(new Event('change'))
  await flushPromises()
  type('กู้คืน')
  await flushPromises()
  const btn = () => document.body.querySelector('[data-test=restore-confirm]')
  expect(btn().disabled).toBe(true)
  pickFile('backup-2569-12-10.zip')
  await flushPromises()
  expect(document.body.textContent).toContain('backup-2569-12-10.zip')
  expect(btn().disabled).toBe(false)
  btn().click()
  await flushPromises()
  expect(db.all('auditLogs').some((l) => l.action === 'backup.restore' && l.detail.includes('backup-2569-12-10.zip'))).toBe(true)
})

test('[scope 8.7.6] a file that is not a backup is refused', async () => {
  const { wrapper } = await mountPage({ route: '/admin/org', accountKey: 'admin', twoFactor: true })
  await flushPromises()
  await openRestoreStep2(wrapper)
  const fromFile = document.body.querySelector('input[data-test=restore-source-file]')
  fromFile.checked = true
  fromFile.dispatchEvent(new Event('change'))
  await flushPromises()
  pickFile('photo.jpg')
  type('กู้คืน')
  await flushPromises()
  expect(document.body.textContent).toContain('ไฟล์สำรองต้องเป็น .zip, .sql หรือ .sql.gz')
  expect(document.body.querySelector('[data-test=restore-confirm]').disabled).toBe(true)
})

// 8.7.5 (2) ตรวจสอบหลักฐาน คะแนน และสรุปผลของทุกคน
test('[scope 8.7.5] HR opens a teacher case: overview has every evaluator, the average and the grade', async () => {
  const { wrapper } = await mountPage({ route: '/hr/cases/se-u-t01-2569-2', accountKey: 'hr' })
  await flushPromises()
  const ov = wrapper.find('[data-test=case-overview]')
  expect(ov.text()).toContain('ครูสมมติ ก.')
  expect(ov.findAll('[data-test=case-evaluator-row]')).toHaveLength(6)
  expect(ov.find('[data-test=case-average]').text()).toContain('85.71')
  expect(ov.text()).toContain('ดีมาก')
  expect(ov.find('[data-test=case-self]').text()).toContain('92.00')
})

test('[scope 8.7.5] an indicator shows the PA1 text, evidence and every evaluator level with comments, read-only', async () => {
  const { wrapper, db } = await mountPage({ route: '/hr/cases/se-u-t01-2569-2/ind-1.6', accountKey: 'hr' })
  await flushPromises()
  const pa = db.get('paAgreements', 'pa-u-t01-2569')
  const id = pa.indicators.find((i) => i.part === 'standard' && i.code === '1.6').id
  const entry = pa.entries.find((e) => e.indicatorId === id)
  expect(entry).toBeTruthy()
  expect(wrapper.text()).toContain(entry.tasks)
  const levels = wrapper.find('[data-test=case-levels]')
  expect(levels.findAll('tbody tr')).toHaveLength(7)
  expect(levels.text()).toContain('ครูให้ตนเอง')
  expect(levels.text()).toContain('ควรเพิ่มหลักฐานผลลัพธ์ผู้เรียนในข้อ 1.6')
  expect(wrapper.find('input[type=radio]').exists()).toBe(false)
  expect(wrapper.find('input[data-test=file-input]').exists()).toBe(false)
})

test('[scope 8.7.5] workload item shows the teaching load and its evidence', async () => {
  const { wrapper } = await mountPage({ route: '/hr/cases/se-u-t01-2570-1/workload', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.find('[data-test=case-workload]').text()).toContain('ชม./สัปดาห์')
})

test('[scope 8.7.5] admin can open the case; teachers and evaluators cannot', async () => {
  const admin = await mountPage({ route: '/hr/cases/se-u-t01-2569-2', accountKey: 'admin', twoFactor: true })
  await flushPromises()
  expect(admin.wrapper.find('[data-test=case-overview]').exists()).toBe(true)
  const teacher = await mountPage({ route: '/hr/cases/se-u-t01-2569-2', accountKey: 'teacher-b' })
  await flushPromises()
  expect(teacher.router.currentRoute.value.path).toBe('/403')
  const director = await mountPage({ route: '/hr/cases/se-u-t01-2569-2', accountKey: 'director' })
  await flushPromises()
  expect(director.router.currentRoute.value.path).toBe('/403')
})

test('[scope 8.7.5] the tracking table links each teacher to the case page', async () => {
  const { wrapper, router } = await mountPage({ route: '/hr/rounds', accountKey: 'hr' })
  await flushPromises()
  const row = wrapper.findAll('[data-test=tracking] tbody tr').find((r) => r.text().startsWith('ครูสมมติ ก.'))
  await row.find('[data-test=case-link]').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toMatch(/^\/hr\/cases\/se-u-t01-2570-1/)
})

test('[scope 8.7.5] the score summary links each teacher to the case page', async () => {
  const { wrapper } = await mountPage({ route: '/hr/summary?round=2569-2', accountKey: 'hr' })
  await flushPromises()
  const link = wrapper.findAll('[data-test=hr-summary] [data-test=case-link]').find((a) => a.text().includes('ครูสมมติ ก.'))
  expect(link.attributes('href')).toContain('/hr/cases/se-u-t01-2569-2')
})

test('[scope 8.7.5] an unknown case shows not found', async () => {
  const { wrapper } = await mountPage({ route: '/hr/cases/se-nobody', accountKey: 'hr' })
  await flushPromises()
  expect(wrapper.text()).toContain('ไม่พบแบบประเมินนี้')
})
