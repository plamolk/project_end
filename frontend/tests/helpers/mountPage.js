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

/** mount แอปทั้งตัวที่ route ที่กำหนด ด้วยบัญชีตัวอย่าง (ข้อมูล mock ใหม่ทุกครั้ง หน่วงเวลา 0) */
export async function mountPage({ route = '/', accountKey = null, role = null, twoFactor = false, component = App, beforeMount = null, storage = undefined } = {}) {
  setMockLatency(0)
  setMockFailureRate(0)
  try { window.localStorage.clear() } catch { /* ไม่มี storage */ }
  resetMockDbForTests(storage)
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())
  const auth = useAuthStore()
  if (accountKey) {
    await auth.loginDemo(accountKey)
    if (twoFactor) await auth.verifyTwoFactor('123456')
    if (role) auth.chooseRole(role)
    else if (!auth.currentRole && auth.roles.length && !auth.needsTwoFactor) auth.chooseRole(auth.roles[0])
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
