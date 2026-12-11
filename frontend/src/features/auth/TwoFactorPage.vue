<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconShieldLock, IconAlertCircle } from '@tabler/icons-vue'
import Button from 'primevue/button'
import { env } from '@/config/env'
import { POLICY } from '@/config/policy'
import { useAuthStore } from '@/stores/auth'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { safeRedirect } from '@/utils/redirect'
import AuthCard from './AuthCard.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const digits = ref(['', '', '', '', '', ''])
const boxes = ref([])
const error = ref('')
const backupInfo = ref(false)
const code = computed(() => digits.value.join(''))

onMounted(() => boxes.value[0]?.focus())

function fill(from, text) {
  const chars = String(text).replace(/\D/g, '').slice(0, 6 - from).split('')
  if (!chars.length) {
    digits.value[from] = ''
    return
  }
  chars.forEach((c, i) => { digits.value[from + i] = c })
  const next = Math.min(from + chars.length, 5)
  nextTick(() => boxes.value[next]?.focus())
  if (code.value.length === 6) submit()
}

function onInput(i, e) {
  error.value = ''
  const value = e.target.value
  if (value.length > 1 && i === 0) digits.value = ['', '', '', '', '', '']
  fill(i, value)
  e.target.value = digits.value[i]
}

function onPaste(i, e) {
  e.preventDefault()
  fill(i, e.clipboardData?.getData('text') || '')
}

function onKeydown(i, e) {
  if (e.key === 'Backspace' && !digits.value[i] && i > 0) boxes.value[i - 1]?.focus()
  if (e.key === 'ArrowLeft' && i > 0) boxes.value[i - 1]?.focus()
  if (e.key === 'ArrowRight' && i < 5) boxes.value[i + 1]?.focus()
}

const { run: submit, pending } = useSubmitOnce(async () => {
  if (code.value.length !== 6) {
    error.value = 'กรอกรหัสให้ครบ 6 หลัก'
    return
  }
  const ok = await auth.verifyTwoFactor(code.value)
  if (!ok) {
    error.value = 'รหัสไม่ถูกต้อง ลองใหม่'
    digits.value = ['', '', '', '', '', '']
    nextTick(() => boxes.value[0]?.focus())
    return
  }
  const redirect = safeRedirect(route.query.redirect)
  if (!auth.currentRole) await router.push({ path: '/choose-role', query: redirect ? { redirect } : {} })
  else await router.push(redirect || auth.homePath)
})
</script>

<template>
  <AuthCard title="ยืนยันตัวตนอีกชั้น">
    <p class="flex gap-2 text-2">
      <IconShieldLock :size="20" class="shrink-0 mt-1" aria-hidden="true" />
      บัญชีที่มีบทบาทแอดมินต้องกรอกรหัส 6 หลักจากแอปยืนยันตัวตนทุกครั้งที่เข้าสู่ระบบ
    </p>
    <form class="mt-5" @submit.prevent="submit">
      <fieldset class="border-0 p-0 m-0">
        <legend class="text-sm font-medium mb-2">รหัส 6 หลัก</legend>
        <div class="flex gap-2 justify-between">
          <input
            v-for="(d, i) in digits" :key="i" :ref="(el) => (boxes[i] = el)"
            data-test="otp" class="otp num" type="text" inputmode="numeric" pattern="[0-9]*" :autocomplete="i === 0 ? 'one-time-code' : 'off'"
            :maxlength="i === 0 ? 6 : 1" :value="d" :aria-label="`หลักที่ ${i + 1}`" :aria-invalid="Boolean(error)" :disabled="pending"
            @input="onInput(i, $event)" @paste="onPaste(i, $event)" @keydown="onKeydown(i, $event)"
          />
        </div>
      </fieldset>
      <p v-if="error" class="flex items-center gap-2 text-sm mt-3" style="color: var(--brand-700)" role="alert">
        <IconAlertCircle :size="18" aria-hidden="true" />{{ error }}
      </p>
      <p v-if="env.apiMode === 'mock'" class="text-sm text-2 mt-3">รหัสตัวอย่าง {{ POLICY.mockTwoFactorCode }}</p>
      <Button type="submit" label="ยืนยัน" class="w-full mt-5" :loading="pending" />
    </form>
    <button type="button" class="text-sm mt-4" style="color: var(--info-700); min-height: 44px" @click="backupInfo = !backupInfo">ใช้รหัสสำรอง</button>
    <p v-if="backupInfo" class="text-sm text-2">รหัสสำรองจะใช้ได้เมื่อเชื่อมต่อระบบจริง แอดมินจะได้รับรหัสสำรองตอนเปิดใช้การยืนยัน 2 ชั้น</p>
    <RouterLink to="/login" class="block text-sm mt-2" @click="auth.logout()">กลับไปเลือกบัญชีอื่น</RouterLink>
  </AuthCard>
</template>

<style scoped>
.otp { width: 100%; max-width: 52px; height: 56px; text-align: center; font-size: 1.5rem; border: 1px solid var(--line-strong); border-radius: var(--radius-control); }
.otp:focus { outline: 2px solid var(--ink); outline-offset: 1px; border-color: var(--ink); }
.otp[aria-invalid='true'] { border-color: var(--brand-600); }
</style>
