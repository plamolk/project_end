import { test, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { mountPage } from '../helpers/mountPage'
import { useAuthStore } from '@/stores/auth'
import { DEMO_PASSWORD, DEMO_BACKUP_CODES } from '@/mocks/seed/users'
import api from '@/api'

async function fillLogin(wrapper, username, password) {
  await wrapper.find('input[data-test=username]').setValue(username)
  await wrapper.find('input[data-test=password]').setValue(password)
  await wrapper.find('form[data-test=login-form]').trigger('submit')
  await flushPromises()
}
async function demoLogin(wrapper, key) {
  await wrapper.find(`[data-test="demo-${key}"]`).trigger('click')
  await wrapper.find('form[data-test=login-form]').trigger('submit')
  await flushPromises()
}
async function typeOtp(wrapper, code) {
  await wrapper.findAll('input[data-test=otp]')[0].setValue(code)
  await flushPromises()
}

test('login page: username + password, no Google/SSO, demo accounts listed', async () => {
  const { wrapper } = await mountPage({ route: '/login' })
  expect(wrapper.find('input[data-test=username]').attributes('autocomplete')).toBe('username')
  expect(wrapper.find('input[data-test=password]').attributes('type')).toBe('password')
  expect(wrapper.text()).not.toContain('เข้าสู่ระบบด้วย Google')
  expect(wrapper.text()).not.toContain('SSO')
  expect(wrapper.text()).toContain('ลืมรหัสผ่านหรือเปลี่ยนโทรศัพท์ ติดต่องานบุคลากร')
  expect(wrapper.text()).toContain(`ทุกบัญชีใช้รหัสผ่าน ${DEMO_PASSWORD}`)
  expect(wrapper.findAll('[data-test^="demo-"]')).toHaveLength(9)
})

test('clicking a demo account fills the form', async () => {
  const { wrapper } = await mountPage({ route: '/login' })
  await wrapper.find('[data-test="demo-teacher-a"]').trigger('click')
  expect(wrapper.find('input[data-test=username]').element.value).toBe('teacher01')
  expect(wrapper.find('input[data-test=password]').element.value).toBe(DEMO_PASSWORD)
})

test('empty form and wrong password show messages that do not say which field is wrong', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await wrapper.find('form[data-test=login-form]').trigger('submit')
  await flushPromises()
  expect(wrapper.find('[data-test=login-error]').text()).toBe('กรอกชื่อผู้ใช้และรหัสผ่าน')
  await fillLogin(wrapper, 'teacher01', 'wrong1234')
  expect(wrapper.find('[data-test=login-error]').text()).toBe('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
  await fillLogin(wrapper, 'nobody', 'wrong1234')
  expect(wrapper.find('[data-test=login-error]').text()).toBe('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
  expect(router.currentRoute.value.path).toBe('/login')
})

test('five wrong passwords lock the account and the page says for how long', async () => {
  const { wrapper } = await mountPage({ route: '/login' })
  for (let i = 0; i < 5; i += 1) await fillLogin(wrapper, 'teacher01', 'wrong1234')
  expect(wrapper.find('[data-test=login-error]').text()).toContain('ลองใหม่ใน 15 นาที')
})

test('teacher-a: password → 2FA (sample code shown) → /me/rounds', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await demoLogin(wrapper, 'teacher-a')
  expect(router.currentRoute.value.path).toBe('/login/2fa')
  expect(wrapper.text()).toContain('รหัสตัวอย่าง 123456')
  expect(wrapper.findAll('input[data-test=otp]')).toHaveLength(6)
  await typeOtp(wrapper, '000000')
  expect(wrapper.text()).toContain('รหัสไม่ถูกต้อง ลองใหม่')
  await typeOtp(wrapper, '123456')
  expect(router.currentRoute.value.path).toBe('/me/rounds')
})

test('redirect query survives 2FA; external targets are ignored', async () => {
  const a = await mountPage({ route: '/login?redirect=/me/summary' })
  await demoLogin(a.wrapper, 'teacher-a')
  await typeOtp(a.wrapper, '123456')
  expect(a.router.currentRoute.value.path).toBe('/me/summary')
  a.wrapper.unmount()
  const b = await mountPage({ route: '/login?redirect=//evil.example' })
  await demoLogin(b.wrapper, 'teacher-a')
  await typeOtp(b.wrapper, '123456')
  expect(b.router.currentRoute.value.path).toBe('/me/rounds')
})

test('teacher-e passes 2FA then chooses between two roles with pending counts', async () => {
  const { wrapper, router, auth } = await mountPage({ route: '/login' })
  await demoLogin(wrapper, 'teacher-e')
  await typeOtp(wrapper, '123456')
  expect(router.currentRoute.value.path).toBe('/choose-role')
  expect(wrapper.findAll('[data-test^="role-"]').map((c) => c.attributes('data-test'))).toEqual(['role-teacher', 'role-evaluator'])
  expect(wrapper.text()).toContain('ครูที่รอให้คะแนน 2 คน')
  await wrapper.find('[data-test=role-evaluator]').trigger('click')
  await flushPromises()
  expect(auth.currentRole).toBe('evaluator')
  expect(router.currentRoute.value.path).toBe('/evaluate')
})

test('first login: new password (rules enforced) → Google Authenticator setup with QR → home', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await demoLogin(wrapper, 'first-login')
  expect(router.currentRoute.value.path).toBe('/login/change-password')
  const setPw = async (a, b) => {
    await wrapper.find('input[data-test=new-password]').setValue(a)
    await wrapper.find('input[data-test=confirm-password]').setValue(b)
    await wrapper.find('form[data-test=password-form]').trigger('submit')
    await flushPromises()
  }
  await setPw('abc', 'abc')
  expect(wrapper.find('[data-test=password-error]').text()).toBe('รหัสผ่านต้องยาวอย่างน้อย 8 ตัว')
  await setPw('NewPass2569', 'NewPass2560')
  expect(wrapper.find('[data-test=password-error]').text()).toBe('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
  await setPw(DEMO_PASSWORD, DEMO_PASSWORD)
  expect(wrapper.find('[data-test=password-error]').text()).toBe('รหัสผ่านใหม่ต้องไม่ซ้ำรหัสผ่านเดิม')
  await setPw('NewPass2569', 'NewPass2569')
  expect(router.currentRoute.value.path).toBe('/login/2fa-setup')
  await flushPromises()
  expect(wrapper.find('img[data-test=qr]').attributes('src')).toMatch(/^data:image\/svg\+xml/)
  expect(wrapper.find('[data-test=manual-key]').text().replace(/\s/g, '')).toMatch(/^[A-Z2-7]{16}$/)
  expect(wrapper.text()).toContain('Google Authenticator')
  await typeOtp(wrapper, '123456')
  expect(router.currentRoute.value.path).toBe('/me/rounds')
  expect(wrapper.find('[data-test=backup-codes]').exists()).toBe(false)
})

test('admin can sign in with a backup code instead of the 6 digits', async () => {
  const { wrapper, router } = await mountPage({ route: '/login' })
  await demoLogin(wrapper, 'admin')
  expect(router.currentRoute.value.path).toBe('/login/2fa')
  await wrapper.find('[data-test=use-backup]').trigger('click')
  await wrapper.find('input[data-test=backup-input]').setValue(DEMO_BACKUP_CODES[0])
  await wrapper.find('form[data-test=backup-form]').trigger('submit')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/admin/users')
})

test('teachers see how to get help instead of a backup code option', async () => {
  const { wrapper } = await mountPage({ route: '/login' })
  await demoLogin(wrapper, 'teacher-a')
  expect(wrapper.find('[data-test=use-backup]').exists()).toBe(false)
  expect(wrapper.text()).toContain('ทำโทรศัพท์หายหรือเปลี่ยนเครื่อง ติดต่องานบุคลากรเพื่อรีเซ็ต')
})

test('after a reload at the 2FA step the app still asks for 2FA', async () => {
  const { router } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a', twoFactor: false })
  expect(router.currentRoute.value.path).toBe('/login/2fa')
  setActivePinia(createPinia())
  const reloaded = useAuthStore()
  expect(reloaded.isLoggedIn).toBe(true)
  expect(reloaded.pendingPath).toBe('/login/2fa')
})

test('step pages only open in order', async () => {
  const { router } = await mountPage({ route: '/login/2fa', accountKey: 'first-login', twoFactor: false })
  expect(router.currentRoute.value.path).toBe('/login/change-password')
  await router.push('/login/2fa-setup')
  expect(router.currentRoute.value.path).toBe('/login/change-password')
  await router.push('/choose-role')
  expect(router.currentRoute.value.path).toBe('/login/change-password')
})

test('a fully signed-in user visiting a step page goes home', async () => {
  const { router } = await mountPage({ route: '/login/2fa', accountKey: 'teacher-a' })
  expect(router.currentRoute.value.path).toBe('/me/rounds')
})

test('pendingCounts per role', async () => {
  await mountPage({ route: '/login' })
  expect(await api.auth.pendingCounts('u-t05')).toEqual({ teacher: 1, evaluator: 2 })
  expect(await api.auth.pendingCounts('u-dir')).toEqual({ evaluator: 3 })
})
