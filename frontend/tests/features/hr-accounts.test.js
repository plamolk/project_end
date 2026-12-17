import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia } from '../setup'
import api from '@/api'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))
const open = () => mountPage({ route: '/hr/accounts', accountKey: 'hr' })
const rowOf = (wrapper, id) => wrapper.find(`[data-test="account-${id}"]`)
const accept = async () => { document.body.querySelector('.p-confirmdialog-accept-button').click(); await flushPromises() }

test('HR nav has the accounts page; rows show username and 2FA status', async () => {
  const { wrapper } = await open()
  expect(wrapper.find('a[href="/hr/accounts"]').exists()).toBe(true)
  const row = rowOf(wrapper, 'u-t01')
  expect(row.text()).toContain('ครูสมมติ ก.')
  expect(row.text()).toContain('teacher01')
  expect(row.text()).toContain('เปิดใช้ 2FA แล้ว')
  expect(rowOf(wrapper, 'u-t12').text()).toContain('รอตั้งรหัสผ่านใหม่')
})

test('search by name or username', async () => {
  const { wrapper } = await open()
  await wrapper.find('input[data-test=account-search]').setValue('teacher12')
  await flushPromises()
  expect(wrapper.findAll('[data-test^="account-u-"]')).toHaveLength(1)
})

test('reset password shows a temporary password once; it logs in and forces a change', async () => {
  const { wrapper, db } = await open()
  await rowOf(wrapper, 'u-t01').find('[data-test=reset-password]').trigger('click')
  await accept()
  const temp = document.body.querySelector('[data-test=temp-password]').textContent.trim()
  expect(temp).toMatch(/^\S{10}$/)
  expect(document.body.textContent).toContain('แสดงครั้งเดียว')
  expect(db.all('auditLogs').at(-1)).toMatchObject({ actorId: 'u-hr', action: 'auth.reset_password' })
  document.body.querySelector('[data-test=temp-close]').click()
  await flushPromises()
  expect(document.body.querySelector('[data-test=temp-password]')).toBeNull()
  expect((await api.auth.login('teacher01', temp)).next).toBe('change_password')
})

test('reset 2FA sends the next login to the setup page', async () => {
  const { wrapper, db } = await open()
  await rowOf(wrapper, 'u-t01').find('[data-test=reset-2fa]').trigger('click')
  await accept()
  expect(db.get('credentials', 'u-t01').twoFactorEnabled).toBe(false)
  expect(rowOf(wrapper, 'u-t01').text()).toContain('ยังไม่ได้ตั้ง 2FA')
  expect(rowOf(wrapper, 'u-t01').find('[data-test=reset-2fa]').exists()).toBe(false)
})

test('HR cannot reset admins or themselves', async () => {
  const { wrapper } = await open()
  expect(rowOf(wrapper, 'u-admin').find('[data-test=reset-password]').exists()).toBe(false)
  expect(rowOf(wrapper, 'u-admin').text()).toContain('แอดมินเท่านั้นที่รีเซ็ตได้')
  expect(rowOf(wrapper, 'u-hr').find('[data-test=reset-password]').exists()).toBe(false)
})

test('a new user without a password gets an issue-temp-password button', async () => {
  const { wrapper } = await mountPage({
    route: '/hr/accounts', accountKey: 'hr',
    beforeMount: async () => { await api.admin.saveUser({ name: 'ครูใหม่ สมมติ', email: 'newbie@example.ac.th', roles: ['teacher'], standing: 'none', departmentId: 'd-it', type: 'internal' }) },
  })
  const row = wrapper.findAll('[data-test^="account-u-"]').find((r) => r.text().includes('ครูใหม่ สมมติ'))
  expect(row.text()).toContain('ยังไม่มีรหัสผ่าน')
  expect(row.find('[data-test=reset-password]').text()).toBe('ออกรหัสชั่วคราว')
})

test('teachers cannot open the accounts page', async () => {
  const { router } = await mountPage({ route: '/hr/accounts', accountKey: 'teacher-a' })
  expect(router.currentRoute.value.path).toBe('/403')
})
