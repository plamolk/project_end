import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import api from '@/api'
import { safeStorage } from '@/api/mock/db'

const KEY = 'bncc-pa-session-v1'
const LAST_ROLE_KEY = 'bncc-pa-last-role-v1'

export const HOME_BY_ROLE = Object.freeze({ teacher: '/me/rounds', evaluator: '/evaluate', hr: '/hr/rounds', admin: '/admin/users' })

function readSession() {
  try {
    const raw = safeStorage()?.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const saved = readSession()
  const user = ref(saved?.user || null)
  const currentRole = ref(saved?.currentRole || null)
  const twoFactorPassed = ref(Boolean(saved?.twoFactorPassed))
  const notFoundEmail = ref('')

  function persist() {
    try {
      const s = safeStorage()
      if (!s) return
      if (!user.value) s.removeItem(KEY)
      else {
        // ไม่เก็บรูปใน session (รูปใหญ่ทำให้พื้นที่เก็บของเบราว์เซอร์เต็ม) · ดึงจากโปรไฟล์เมื่อต้องใช้
        const { avatarUrl, signatureUrl, ...light } = user.value
        s.setItem(KEY, JSON.stringify({ user: light, currentRole: currentRole.value, twoFactorPassed: twoFactorPassed.value }))
      }
    } catch { /* ทำงานต่อโดยไม่จำ session */ }
  }

  const roles = computed(() => user.value?.roles || [])
  const isLoggedIn = computed(() => Boolean(user.value))
  const needsTwoFactor = computed(() => roles.value.includes('admin') && !twoFactorPassed.value)
  const homePath = computed(() => {
    if (!user.value) return '/login'
    if (!currentRole.value) return '/choose-role'
    return HOME_BY_ROLE[currentRole.value] || '/403'
  })

  function isReadOnly(route) {
    const meta = route?.meta || {}
    return Boolean(meta.readOnlyFor?.includes(currentRole.value) && !meta.roles?.includes(currentRole.value))
  }

  function settleRole() {
    if (needsTwoFactor.value) return 'two_factor'
    if (roles.value.length > 1 && !currentRole.value) return 'choose_role'
    if (!currentRole.value) currentRole.value = roles.value[0] || null
    return 'ok'
  }

  /** @returns {Promise<'ok'|'two_factor'|'choose_role'|'not_found'>} */
  async function loginDemo(key) {
    const res = await api.auth.loginDemo(key)
    if (res.notFound) {
      user.value = null
      notFoundEmail.value = res.email || ''
      persist()
      return 'not_found'
    }
    user.value = res.user
    currentRole.value = null
    twoFactorPassed.value = false
    const next = settleRole()
    persist()
    return next
  }

  async function verifyTwoFactor(code) {
    const ok = await api.auth.verifyTwoFactor(code)
    if (ok) {
      twoFactorPassed.value = true
      settleRole()
      persist()
    }
    return ok
  }

  function readLastRoles() {
    try { return JSON.parse(safeStorage()?.getItem(LAST_ROLE_KEY) || '{}') || {} } catch { return {} }
  }

  /** บทบาทที่ผู้ใช้เลือกครั้งล่าสุด (สเปก 7.1 จำบทบาทล่าสุดไว้) */
  const lastRole = computed(() => (user.value ? readLastRoles()[user.value.id] || null : null))

  function chooseRole(role) {
    if (!roles.value.includes(role)) return
    currentRole.value = role
    persist()
    try { safeStorage()?.setItem(LAST_ROLE_KEY, JSON.stringify({ ...readLastRoles(), [user.value.id]: role })) } catch { /* ไม่จำก็ได้ */ }
  }

  function setUser(next) {
    user.value = next
    persist()
  }

  function logout() {
    user.value = null
    currentRole.value = null
    twoFactorPassed.value = false
    persist()
  }

  return { user, currentRole, twoFactorPassed, notFoundEmail, lastRole, roles, isLoggedIn, needsTwoFactor, homePath, isReadOnly, loginDemo, verifyTwoFactor, chooseRole, setUser, logout }
})
