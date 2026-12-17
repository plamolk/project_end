import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import api from '@/api'
import { safeStorage } from '@/api/mock/db'

const KEY = 'bncc-pa-session-v2'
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

export const STEP_PATH = Object.freeze({ change_password: '/login/change-password', setup_2fa: '/login/2fa-setup', two_factor: '/login/2fa' })

export const useAuthStore = defineStore('auth', () => {
  const saved = readSession()
  const user = ref(saved?.user || null)
  const currentRole = ref(saved?.currentRole || null)
  /** ขั้นที่ค้างหลังรหัสผ่านถูก: 'change_password' | 'setup_2fa' | 'two_factor' | null */
  const step = ref(saved?.user && STEP_PATH[saved?.step] ? saved.step : null)

  function persist() {
    try {
      const s = safeStorage()
      if (!s) return
      if (!user.value) s.removeItem(KEY)
      else {
        // ไม่เก็บรูปใน session (รูปใหญ่ทำให้พื้นที่เก็บของเบราว์เซอร์เต็ม) · ดึงจากโปรไฟล์เมื่อต้องใช้
        const { avatarUrl, signatureUrl, ...light } = user.value
        s.setItem(KEY, JSON.stringify({ user: light, currentRole: currentRole.value, step: step.value }))
      }
    } catch { /* ทำงานต่อโดยไม่จำ session */ }
  }

  const roles = computed(() => user.value?.roles || [])
  const isLoggedIn = computed(() => Boolean(user.value))
  const pendingPath = computed(() => (user.value && step.value ? STEP_PATH[step.value] : null))
  const needsPasswordChange = computed(() => isLoggedIn.value && step.value === 'change_password')
  const needsTwoFactorSetup = computed(() => isLoggedIn.value && step.value === 'setup_2fa')
  const needsTwoFactor = computed(() => isLoggedIn.value && step.value === 'two_factor')
  const twoFactorPassed = computed(() => isLoggedIn.value && !step.value)
  const homePath = computed(() => {
    if (!user.value) return '/login'
    if (pendingPath.value) return pendingPath.value
    if (!currentRole.value) return '/choose-role'
    return HOME_BY_ROLE[currentRole.value] || '/403'
  })

  function isReadOnly(route) {
    const meta = route?.meta || {}
    return Boolean(meta.readOnlyFor?.includes(currentRole.value) && !meta.roles?.includes(currentRole.value))
  }

  function settleRole() {
    if (!currentRole.value && roles.value.length === 1) currentRole.value = roles.value[0]
  }

  /** หน้าถัดไปหลังผ่านแต่ละขั้น (ส่ง redirect ต่อไปทุกขั้น) */
  function nextLocation(redirect) {
    const query = redirect ? { redirect } : {}
    if (pendingPath.value) return { path: pendingPath.value, query }
    if (!currentRole.value) return { path: '/choose-role', query }
    return redirect || homePath.value
  }

  /** @returns {Promise<{status:'ok'|'invalid'|'locked'|'disabled', minutes?:number}>} */
  async function login(username, password) {
    const res = await api.auth.login(username, password)
    if (res.status !== 'ok') return res
    user.value = res.user
    currentRole.value = null
    step.value = res.next
    persist()
    return { status: 'ok' }
  }

  async function changePassword(newPassword) {
    const res = await api.auth.changePassword(user.value.id, newPassword)
    step.value = res.next
    persist()
  }

  const startTwoFactorSetup = () => api.auth.startTwoFactorSetup(user.value.id)

  /** @returns {Promise<{ok:boolean, backupCodes:string[]}>} */
  async function confirmTwoFactorSetup(code) {
    const res = await api.auth.confirmTwoFactorSetup(user.value.id, code)
    if (res.ok) {
      step.value = null
      settleRole()
      persist()
    }
    return res
  }

  async function verifyTwoFactor(code) {
    const ok = await api.auth.verifyTwoFactor(user.value?.id, code)
    if (ok) {
      step.value = null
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
    if (!roles.value.includes(role) || step.value) return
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
    step.value = null
    persist()
  }

  return {
    user, currentRole, step, lastRole, roles, isLoggedIn, pendingPath, needsPasswordChange, needsTwoFactorSetup, needsTwoFactor, twoFactorPassed, homePath,
    isReadOnly, nextLocation, login, changePassword, startTwoFactorSetup, confirmTwoFactorSetup, verifyTwoFactor, chooseRole, setUser, logout,
  }
})
