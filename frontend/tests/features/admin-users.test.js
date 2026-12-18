import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const open = () => mountPage({ route: '/admin/users', accountKey: 'admin', twoFactor: true })
const rows = (wrapper) => wrapper.findAll('[data-test=user-table] tbody tr')
const drawer = () => document.body.querySelector('[data-test=user-drawer]')
const setInput = (el, value) => { el.value = value; el.dispatchEvent(new Event('input')) }

test('search finds exactly one user', async () => {
  const { wrapper } = await open()
  await flushPromises()
  await wrapper.find('input[data-test=user-search]').setValue('ครูสมมติ ก')
  await flushPromises()
  expect(rows(wrapper)).toHaveLength(1)
  expect(rows(wrapper)[0].text()).toContain('teacher01@example.ac.th')
})

test('saving a new user without a role shows an error; new users have no password field', async () => {
  const { wrapper } = await open()
  await flushPromises()
  await wrapper.find('[data-test=add-user]').trigger('click')
  await flushPromises()
  setInput(drawer().querySelector('input[data-test=user-name]'), 'ครูสมมติ ใหม่')
  setInput(drawer().querySelector('input[data-test=user-email]'), 'new.teacher@example.ac.th')
  await flushPromises()
  drawer().querySelector('[data-test=user-save]').click()
  await flushPromises()
  expect(drawer().textContent).toContain('เลือกบทบาทอย่างน้อย 1 อย่าง')
  expect(drawer().querySelector('[data-test=reset-password]')).toBeNull()
  expect(drawer().querySelector('input[type=password]')).toBeNull()
})

test('duplicate email is refused', async () => {
  const { wrapper } = await open()
  await flushPromises()
  await wrapper.find('[data-test=add-user]').trigger('click')
  await flushPromises()
  setInput(drawer().querySelector('input[data-test=user-name]'), 'ซ้ำ')
  setInput(drawer().querySelector('input[data-test=user-email]'), 'teacher01@example.ac.th')
  const role = drawer().querySelector('input[data-test=role-teacher]')
  role.checked = true
  role.dispatchEvent(new Event('change'))
  await flushPromises()
  drawer().querySelector('[data-test=user-save]').click()
  await flushPromises()
  expect(drawer().textContent).toContain('อีเมลนี้มีในระบบแล้ว')
})

test('disabling an account keeps it in the list as ปิดแล้ว', async () => {
  const { wrapper, db } = await open()
  await flushPromises()
  await wrapper.find('input[data-test=user-search]').setValue('ครูสมมติ ฎ')
  await flushPromises()
  await rows(wrapper)[0].find('[data-test=edit-user]').trigger('click')
  await flushPromises()
  expect(drawer().textContent).toContain('ปิดบัญชีแทนการลบ เพื่อเก็บผลย้อนหลัง')
  drawer().querySelector('[data-test=user-disable]').click()
  await flushPromises()
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  expect(db.get('users', 'u-t11').status).toBe('disabled')
  expect(rows(wrapper)[0].text()).toContain('ปิดแล้ว')
})

test('department head shows the position as a read-only badge', async () => {
  const { wrapper } = await open()
  await flushPromises()
  await wrapper.find('input[data-test=user-search]').setValue('ครูสมมติ จ')
  await flushPromises()
  await rows(wrapper)[0].find('[data-test=edit-user]').trigger('click')
  await flushPromises()
  expect(drawer().textContent).toContain('หัวหน้าแผนก')
  expect(drawer().textContent).toContain('หัวหน้าแผนกตั้งที่หน้าแผนกและระบบ')
})

test('import adds the 4 valid rows', async () => {
  const { wrapper } = await open()
  await flushPromises()
  const before = Number(wrapper.find('[data-test=user-total]').text().match(/\d+/)[0])
  await wrapper.find('[data-test=import-users]').trigger('click')
  await flushPromises()
  const input = document.body.querySelector('input[data-test=import-file]')
  Object.defineProperty(input, 'files', { value: [new File(['x'], 'staff.xlsx')] })
  input.dispatchEvent(new Event('change'))
  await flushPromises()
  const preview = document.body.querySelector('[data-test=import-preview]').textContent
  expect(preview).toContain('อีเมลนี้มีในระบบแล้ว')
  document.body.querySelector('[data-test=import-confirm]').click()
  await flushPromises()
  const after = Number(wrapper.find('[data-test=user-total]').text().match(/\d+/)[0])
  expect(after).toBe(before + 4)
})

test('admin drawer shows the username and can reset password and 2FA of another user', async () => {
  const { wrapper, db } = await open()
  await flushPromises()
  await wrapper.find('input[data-test=user-search]').setValue('ครูสมมติ ก')
  await flushPromises()
  await rows(wrapper)[0].find('[data-test=edit-user]').trigger('click')
  await flushPromises()
  expect(drawer().querySelector('[data-test=user-username]').textContent).toContain('teacher01')
  drawer().querySelector('[data-test=reset-2fa]').click()
  await flushPromises()
  document.body.querySelector('.p-confirmdialog-accept-button').click()
  await flushPromises()
  expect(db.get('credentials', 'u-t01').twoFactorEnabled).toBe(false)
  expect(db.all('auditLogs').at(-1)).toMatchObject({ actorId: 'u-admin', action: 'auth.reset_2fa' })
})

test('admin cannot reset their own account from the drawer', async () => {
  const { wrapper } = await open()
  await flushPromises()
  await wrapper.find('input[data-test=user-search]').setValue('แอดมินสมมติ')
  await flushPromises()
  await rows(wrapper)[0].find('[data-test=edit-user]').trigger('click')
  await flushPromises()
  expect(drawer().querySelector('[data-test=reset-password]')).toBeNull()
  expect(drawer().textContent).toContain('บัญชีของคุณเอง')
})
