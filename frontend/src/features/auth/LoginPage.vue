<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconAlertCircle, IconChevronRight, IconEye, IconEyeOff, IconUserCircle } from '@tabler/icons-vue'
import Button from 'primevue/button'
import api from '@/api'
import { env } from '@/config/env'
import { DEMO_PASSWORD } from '@/mocks/seed/users'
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

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const submitBtn = ref(null)
const accounts = ref([])
const loadState = ref('loading')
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

async function fillDemo(account) {
  username.value = account.username
  password.value = DEMO_PASSWORD
  error.value = ''
  await nextTick()
  submitBtn.value?.$el?.focus?.()
}

const MESSAGES = {
  invalid: () => 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
  locked: (r) => `ใส่รหัสผ่านผิดหลายครั้ง บัญชีถูกล็อกชั่วคราว ลองใหม่ใน ${r.minutes} นาที หรือติดต่องานบุคลากร`,
  disabled: () => 'บัญชีนี้ถูกปิดใช้งาน ติดต่องานบุคลากร',
}

const { run: submit, pending } = useSubmitOnce(async () => {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = 'กรอกชื่อผู้ใช้และรหัสผ่าน'
    return
  }
  let res
  try {
    res = await auth.login(username.value, password.value)
  } catch {
    error.value = 'เข้าสู่ระบบไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่'
    return
  }
  if (res.status !== 'ok') {
    error.value = MESSAGES[res.status]?.(res) || MESSAGES.invalid()
    password.value = ''
    return
  }
  await router.push(auth.nextLocation(redirect.value))
})
</script>

<template>
  <AuthCard title="เข้าสู่ระบบ" :wide="isMock">
    <p v-if="auth.isLoggedIn && auth.currentRole && !auth.pendingPath" class="text-sm mb-4 p-3 rounded-md" style="background: var(--info-50); color: var(--info-700)">
      ตอนนี้เข้าสู่ระบบในชื่อ {{ auth.user.name }} ·
      <RouterLink :to="auth.homePath">กลับหน้าหลัก</RouterLink>
    </p>
    <form data-test="login-form" class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <label class="field">
        <span>ชื่อผู้ใช้</span>
        <input v-model="username" data-test="username" class="text-input" autocomplete="username" autocapitalize="none" spellcheck="false" :aria-invalid="Boolean(error)" @input="error = ''" />
      </label>
      <label class="field">
        <span>รหัสผ่าน</span>
        <span class="relative block">
          <input v-model="password" data-test="password" :type="showPassword ? 'text' : 'password'" class="text-input pr-12" autocomplete="current-password" :aria-invalid="Boolean(error)" @input="error = ''" />
          <button type="button" class="eye" :aria-label="showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'" @click="showPassword = !showPassword">
            <component :is="showPassword ? IconEyeOff : IconEye" :size="20" aria-hidden="true" />
          </button>
        </span>
      </label>
      <p v-if="error" class="flex items-center gap-2 text-sm" style="color: var(--brand-700)" role="alert">
        <IconAlertCircle :size="18" class="shrink-0" aria-hidden="true" /><span data-test="login-error">{{ error }}</span>
      </p>
      <Button ref="submitBtn" type="submit" label="เข้าสู่ระบบ" class="w-full" :loading="pending" />
    </form>
    <p class="text-sm text-2 mt-4">ลืมรหัสผ่านหรือเปลี่ยนโทรศัพท์ ติดต่องานบุคลากรเพื่อรีเซ็ต · ระบบนี้ไม่มีการสมัครเอง</p>

    <section v-if="isMock" class="mt-6 pt-5" style="border-top: 1px solid var(--line)" aria-labelledby="demo-title">
      <h2 id="demo-title" class="font-semibold">บัญชีตัวอย่าง</h2>
      <p class="text-sm text-2 mt-1 mb-3">ข้อมูลสมมติทั้งหมด · ทุกบัญชีใช้รหัสผ่าน <strong class="num">{{ DEMO_PASSWORD }}</strong> · กดบัญชีเพื่อกรอกให้ แล้วกดเข้าสู่ระบบ</p>
      <SkeletonBlock v-if="loadState === 'loading'" :lines="4" />
      <ErrorState v-else-if="loadState === 'error'" @retry="load" />
      <ul v-else class="m-0 p-0 list-none grid gap-2 sm:grid-cols-2">
        <li v-for="a in accounts" :key="a.key">
          <button type="button" :data-test="`demo-${a.key}`" class="demo-btn" :aria-pressed="username === a.username" @click="fillDemo(a)">
            <IconUserCircle :size="22" class="shrink-0 text-3" aria-hidden="true" />
            <span class="flex-1 min-w-0 text-left">
              <span class="block font-medium">{{ a.label }} <span class="text-xs text-2 num">{{ a.username }}</span></span>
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
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.875rem; font-weight: 500; }
.text-input { min-height: 48px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; font-weight: 400; background: #fff; width: 100%; }
.text-input[aria-invalid='true'] { border-color: var(--brand-600); }
.eye { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; color: var(--text-2); }
.demo-btn { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 56px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--radius-control); background: #fff; }
.demo-btn:hover, .demo-btn[aria-pressed='true'] { border-color: var(--brand-600); background: var(--brand-50); }
</style>
