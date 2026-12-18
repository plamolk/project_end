import { test, expect } from 'vitest'
import { resolveAccess } from '@/router/access'
import { navFor, bottomNavFor } from '@/router/nav'

const r = (path, meta = {}) => ({ path, fullPath: path, meta: { layout: 'app', ...meta } })
const anon = { isLoggedIn: false, needsTwoFactor: false, currentRole: null, homePath: '/login' }
const teacher = { isLoggedIn: true, needsTwoFactor: false, currentRole: 'teacher', homePath: '/me/rounds' }
const admin2fa = { isLoggedIn: true, needsTwoFactor: false, currentRole: 'admin', homePath: '/admin/users' }
const adminNo2fa = { ...admin2fa, needsTwoFactor: true }
const multiNoRole = { isLoggedIn: true, needsTwoFactor: false, currentRole: null, homePath: '/choose-role' }

test('anonymous to /me/rounds → /login with redirect', () => {
  expect(resolveAccess(r('/me/rounds', { roles: ['teacher'] }), anon)).toEqual({ redirect: '/login?redirect=/me/rounds' })
})

test('auth and public pages are open', () => {
  expect(resolveAccess(r('/login', { layout: 'auth' }), anon)).toEqual({ ok: true })
  expect(resolveAccess(r('/share/x', { layout: 'public' }), anon)).toEqual({ ok: true })
})

test('teacher to /hr/rounds → 403', () => {
  expect(resolveAccess(r('/hr/rounds', { roles: ['hr'], readOnlyFor: ['admin'] }), teacher)).toEqual({ redirect: '/403' })
})

test('admin without 2FA → /login/2fa', () => {
  expect(resolveAccess(r('/admin/users', { roles: ['admin'] }), adminNo2fa)).toEqual({ redirect: '/login/2fa' })
})

test('pending login step wins over everything else', () => {
  const pending = { ...teacher, currentRole: null, pendingPath: '/login/change-password' }
  expect(resolveAccess(r('/me/rounds', { roles: ['teacher'] }), pending)).toEqual({ redirect: '/login/change-password' })
  expect(resolveAccess(r('/login/2fa', { layout: 'auth' }), pending)).toEqual({ redirect: '/login/change-password' })
  expect(resolveAccess(r('/login/change-password', { layout: 'auth' }), pending)).toEqual({ ok: true })
  expect(resolveAccess(r('/choose-role', { layout: 'auth' }), pending)).toEqual({ redirect: '/login/change-password' })
  expect(resolveAccess(r('/login/2fa-setup', { layout: 'auth' }), anon)).toEqual({ redirect: '/login' })
  expect(resolveAccess(r('/login/2fa', { layout: 'auth' }), teacher)).toEqual({ redirect: '/me/rounds' })
})

test('logged in without a role → /choose-role', () => {
  expect(resolveAccess(r('/me/rounds', { roles: ['teacher'] }), multiNoRole)).toEqual({ redirect: '/choose-role' })
})

test('admin to /hr/summary allowed read-only', () => {
  expect(resolveAccess(r('/hr/summary', { roles: ['hr'], readOnlyFor: ['admin'] }), admin2fa)).toEqual({ ok: true })
})

test('root redirects to role home', () => {
  expect(resolveAccess(r('/'), teacher)).toEqual({ redirect: '/me/rounds' })
})

test('navigation per role', () => {
  expect(navFor('teacher').map((n) => n.to)).toEqual(['/me/rounds', '/me/pa', '/me/salary', '/me/summary', '/me/profile'])
  expect(bottomNavFor('teacher')).toHaveLength(4)
  expect(bottomNavFor('hr')).toHaveLength(0)
  expect(navFor('hr').map((n) => n.to)).toEqual(['/hr/rounds', '/hr/summary', '/hr/indicators', '/hr/committee', '/hr/accounts'])
  const adminNav = navFor('admin')
  expect(adminNav.find((n) => n.children)?.label).toBe('ดูข้อมูลงานบุคลากร (อ่านอย่างเดียว)')
  expect(adminNav.find((n) => n.children).children.map((c) => c.to)).toContain('/hr/committee')
})
