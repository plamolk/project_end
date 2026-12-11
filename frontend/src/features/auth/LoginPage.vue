<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconBrandGoogle, IconBuildingBank, IconChevronRight, IconInfoCircle, IconUserCircle } from '@tabler/icons-vue'
import api from '@/api'
import { env } from '@/config/env'
import { POLICY } from '@/config/policy'
import { useAuthStore } from '@/stores/auth'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { safeRedirect } from '@/utils/redirect'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import AuthCard from './AuthCard.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const isMock = env.apiMode === 'mock'

const accounts = ref([])
const loadState = ref('loading')
const hint = ref('')
const demoSection = ref(null)
const busyKey = ref(null)
const redirect = computed(() => safeRedirect(route.query.redirect))

async function load() {
  if (!isMock) return
  loadState.value = 'loading'
  try {
    accounts.value = await api.auth.listDemoAccounts()
    loadState.value = 'ready'
  } catch {
    loadState.value = 'error'
  }
}
onMounted(load)

async function pointToDemo() {
  if (!isMock) return
  hint.value = 'โหมดตัวอย่าง: เลือกบัญชีด้านล่าง'
  await nextTick()
  demoSection.value?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  demoSection.value?.querySelector('button')?.focus?.({ preventScroll: true })
}

const { run: login, pending } = useSubmitOnce(async (key) => {
  busyKey.value = key
  try {
    const next = await auth.loginDemo(key)
    const query = redirect.value ? { redirect: redirect.value } : {}
    if (next === 'not_found') await router.push('/login/not-found')
    else if (next === 'two_factor') await router.push({ path: '/login/2fa', query })
    else if (next === 'choose_role') await router.push({ path: '/choose-role', query })
    else await router.push(redirect.value || auth.homePath)
  } catch {
    hint.value = 'เข้าสู่ระบบไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่'
  } finally {
    busyKey.value = null
  }
})
</script>

<template>
  <AuthCard title="เข้าสู่ระบบ" :wide="isMock">
    <p v-if="auth.isLoggedIn && auth.currentRole" class="text-sm mb-4 p-3 rounded-md" style="background: var(--info-50); color: var(--info-700)">
      ตอนนี้เข้าสู่ระบบในชื่อ {{ auth.user.name }} ·
      <RouterLink :to="auth.homePath">กลับหน้าหลัก</RouterLink>
    </p>
    <div class="flex flex-col gap-3">
      <button type="button" data-test="google" class="sso-btn" @click="pointToDemo">
        <IconBrandGoogle :size="20" aria-hidden="true" />เข้าสู่ระบบด้วย Google
      </button>
      <button type="button" data-test="sso" class="sso-btn" @click="pointToDemo">
        <IconBuildingBank :size="20" aria-hidden="true" />เข้าสู่ระบบด้วย SSO ของวิทยาลัย
      </button>
    </div>
    <p class="text-sm text-2 mt-4">ระบบนี้ไม่มีการสมัครเอง ติดต่อแอดมินของวิทยาลัย</p>
    <p v-if="hint" class="flex items-center gap-2 text-sm mt-4 p-3 rounded-md" style="background: var(--warning-50); color: var(--warning-700)" role="status">
      <IconInfoCircle :size="18" aria-hidden="true" />{{ hint }}
    </p>

    <!-- passwordLogin ปิดไว้ตามค่าตั้งต้น Q14/Q15 -->
    <template v-if="POLICY.passwordLogin" />

    <section v-if="isMock" ref="demoSection" class="mt-6 pt-5" style="border-top: 1px solid var(--line)" aria-labelledby="demo-title">
      <h2 id="demo-title" class="font-semibold">บัญชีตัวอย่าง</h2>
      <p class="text-sm text-2 mt-1 mb-3">ข้อมูลทั้งหมดเป็นข้อมูลสมมติ ใช้สำหรับตรวจหน้าจอก่อนเชื่อมต่อระบบจริง</p>
      <SkeletonBlock v-if="loadState === 'loading'" :lines="4" />
      <ErrorState v-else-if="loadState === 'error'" @retry="load" />
      <ul v-else class="m-0 p-0 list-none grid gap-2 sm:grid-cols-2">
        <li v-for="a in accounts" :key="a.key">
          <button type="button" :data-test="`demo-${a.key}`" class="demo-btn" :disabled="pending" :aria-busy="busyKey === a.key" @click="login(a.key)">
            <IconUserCircle :size="22" class="shrink-0 text-3" aria-hidden="true" />
            <span class="flex-1 min-w-0 text-left">
              <span class="block font-medium">{{ a.label }}</span>
              <span class="block text-xs text-2">{{ a.description }}</span>
            </span>
            <IconChevronRight :size="18" class="shrink-0 text-3" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>
  </AuthCard>
</template>

<style scoped>
.sso-btn { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-weight: 500; }
.sso-btn:hover { border-color: var(--ink); }
.demo-btn { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 56px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--radius-control); background: #fff; }
.demo-btn:hover:not(:disabled) { border-color: var(--brand-600); background: var(--brand-50); }
.demo-btn:disabled { opacity: 0.6; }
</style>
