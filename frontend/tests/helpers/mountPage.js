import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import App from '@/App.vue'
import { createAppRouter } from '@/router'
import { useAuthStore } from '@/stores/auth'
import { resetMockDbForTests, getMockDb } from '@/api/mock/store'
import { setMockLatency, setMockFailureRate } from '@/api/mock/latency'
import { primeLocaleTh } from '@/app/primevue-preset'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/mocks/seed/users'

/** mount แอปทั้งตัวที่ route ที่กำหนด ด้วยบัญชีตัวอย่าง (ข้อมูล mock ใหม่ทุกครั้ง หน่วงเวลา 0)
 *  เข้าระบบด้วยรหัสผ่านตัวอย่างและผ่าน 2FA ให้ (twoFactor: false = ค้างที่ขั้นรหัส 6 หลัก) */
export async function mountPage({ route = '/', accountKey = null, role = null, twoFactor = true, component = App, beforeMount = null, storage = undefined } = {}) {
  setMockLatency(0)
  setMockFailureRate(0)
  try { window.localStorage.clear() } catch { /* ไม่มี storage */ }
  resetMockDbForTests(storage)
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())
  const auth = useAuthStore()
  if (accountKey) {
    const username = getMockDb().get('credentials', DEMO_ACCOUNTS[accountKey])?.username
    await auth.login(username, DEMO_PASSWORD)
    if (twoFactor && auth.needsTwoFactor) await auth.verifyTwoFactor('123456')
    if (role) auth.chooseRole(role)
    else if (!auth.currentRole && auth.roles.length && !auth.pendingPath) auth.chooseRole(auth.roles[0])
  }
  if (beforeMount) await beforeMount({ db: getMockDb(), auth })
  router.push(route)
  await router.isReady()
  const wrapper = mount(component, {
    attachTo: document.body,
    global: { plugins: [pinia, router, [PrimeVue, { theme: 'none', locale: primeLocaleTh }], ToastService, ConfirmationService] },
  })
  await flushPromises()
  return { wrapper, router, auth, pinia, db: getMockDb() }
}
