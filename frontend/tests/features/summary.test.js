import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

test('teacher-a 2569-2: totals 92.00 · 85.71 · 100, grade ดีมาก, comments without committee names', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  const total = wrapper.find('[data-test=row-total]').text()
  expect(total).toContain('92.00')
  expect(total).toContain('85.71')
  expect(total).toContain('100')
  expect(wrapper.find('[data-test=final-grade]').text()).toContain('ดีมาก')
  expect(wrapper.text()).toContain('ผู้ประเมิน (เฉลี่ย 6 คน)')
  const comments = wrapper.find('[data-test=comments]').text()
  expect(comments).toContain('ควรเพิ่มหลักฐานผลลัพธ์ผู้เรียนในข้อ 1.6')
  expect(comments).not.toContain('รองฯ วิชาการ สมมติ')
  expect(wrapper.text()).not.toContain('ผู้ประเมินคนที่')
})

test('without ?round the latest round with results is shown', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.find('[data-test=row-total]').text()).toContain('85.71')
})

test('round still being evaluated hides the evaluator average', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2570-1', accountKey: 'teacher-c' })
  await flushPromises()
  expect(wrapper.text()).toContain('ผลจะแสดงเมื่อผู้ประเมินยืนยันครบ')
  expect(wrapper.find('[data-test=comments]').exists()).toBe(false)
})

test('regenerating the link changes the token and expires the old one', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  const oldLink = wrapper.find('input[data-test=share-link]').element.value
  expect(oldLink).toContain('#/share/demo-public')
  expect(wrapper.text()).toContain('หน้าสาธารณะไม่แสดงเลขบัตรประชาชนและเงินเดือน')
  await wrapper.find('[data-test=regenerate]').trigger('click')
  await flushPromises()
  expect(document.body.textContent).toContain('ลิงก์เดิมจะใช้ไม่ได้ทันที')
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  const newLink = wrapper.find('input[data-test=share-link]').element.value
  expect(newLink).not.toBe(oldLink)
  expect((await api.publicApi.getShare('demo-public', null)).status).toBe('expired')
  const token = newLink.split('/share/')[1]
  expect((await api.publicApi.getShare(token, null)).status).toBe('ok')
  expect(db.get('shares', 'demo-public').revoked).toBe(true)
})

test('changing visibility to evaluators requires login on the public page', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  await wrapper.find('input[data-test=visibility-evaluators]').trigger('change')
  await flushPromises()
  expect((await api.publicApi.getShare('demo-public', null)).status).toBe('login_required')
})

test('public share data never includes ID card or salary fields', async () => {
  await mountPage({ route: '/login' })
  const res = await api.publicApi.getShare('demo-public', null)
  expect(res.status).toBe('ok')
  const json = JSON.stringify(res.data)
  expect(json).not.toMatch(/citizen|idCard|salary|email|phone/i)
  expect(res.data.scores.total).toBe(85.71)
})

test('summary page offers PA1 and self-assessment documents', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  const exp = wrapper.find('[data-test=document-export]')
  expect(exp.text()).toContain('PA1')
  expect(exp.text()).toContain('แบบประเมินตนเอง')
  expect(exp.find('.doc-preview [data-test=doc-pa]').exists()).toBe(true)
  expect(wrapper.text()).not.toContain('เล่ม PA ฉบับเต็ม')
})

test('profile: phone can be saved; email and standing are read-only', async () => {
  const { wrapper, db } = await mountPage({ route: '/me/profile', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.find('input[data-test=profile-email]').attributes('readonly')).toBeDefined()
  await wrapper.find('input[data-test=profile-phone]').setValue('080-000-0000')
  await wrapper.find('[data-test=profile-save]').trigger('click')
  await flushPromises()
  expect(db.get('users', 'u-t01').phone).toBe('080-000-0000')
  expect(wrapper.find('[data-test=signature-pad]').exists()).toBe(false)
})

test('profile of an evaluator shows the signature pad', async () => {
  const { wrapper } = await mountPage({ route: '/me/profile', accountKey: 'director' })
  await flushPromises()
  expect(wrapper.find('[data-test=signature-pad]').exists()).toBe(true)
})

test('[final review] teacher sees per-item evaluator comments after all evaluators confirm', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  const block = wrapper.find('[data-test=item-comments]')
  expect(block.exists()).toBe(true)
  expect(block.text()).toContain('ตัวชี้วัด 1.6')
  expect(block.text()).not.toContain('ผู้ประเมินคนที่')
  expect(block.text()).toContain('ควรเพิ่มหลักฐานผลลัพธ์ผู้เรียนในข้อ 1.6')
})

test('[final review] per-item comments stay hidden while evaluation is in progress', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2570-1', accountKey: 'teacher-c' })
  await flushPromises()
  expect(wrapper.find('[data-test=item-comments]').exists()).toBe(false)
})

test('[final review] in preview mode the share panel explains links work only in this browser', async () => {
  const { wrapper } = await mountPage({ route: '/me/summary?round=2569-2', accountKey: 'teacher-a' })
  await flushPromises()
  expect(wrapper.find('[data-test=share-mock-note]').text()).toContain('ลิงก์ที่สร้างหรือเปลี่ยนในโหมดตัวอย่างเปิดได้เฉพาะในเบราว์เซอร์นี้')
})
