<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconShieldLock, IconAlertCircle } from '@tabler/icons-vue'
import Button from 'primevue/button'
import { env } from '@/config/env'
import { POLICY } from '@/config/policy'
import { useAuthStore } from '@/stores/auth'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { safeRedirect } from '@/utils/redirect'
import AuthCard from './AuthCard.vue'
import OtpInput from './OtpInput.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const otp = ref(null)
const error = ref('')
const useBackup = ref(false)
const backupCode = ref('')
const isAdmin = computed(() => auth.roles.includes('admin'))

async function finish() {
  await router.push(auth.nextLocation(safeRedirect(route.query.redirect)))
}

const { run: submit, pending } = useSubmitOnce(async (code) => {
  if (String(code || '').length !== 6) {
    error.value = 'กรอกรหัสให้ครบ 6 หลัก'
    return
  }
  if (await auth.verifyTwoFactor(code)) return finish()
  error.value = 'รหัสไม่ถูกต้อง ลองใหม่'
  otp.value?.clear()
})

const { run: submitBackup, pending: backupPending } = useSubmitOnce(async () => {
  const code = backupCode.value.trim().toUpperCase()
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    error.value = 'รหัสสำรองมีรูปแบบ ABCD-EFGH'
    return
  }
  if (await auth.verifyTwoFactor(code)) return finish()
  error.value = 'รหัสสำรองไม่ถูกต้องหรือใช้ไปแล้ว'
})

function backToLogin() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <AuthCard title="ยืนยันตัวตนอีกชั้น">
    <p class="flex gap-2 text-2">
      <IconShieldLock :size="20" class="shrink-0 mt-1" aria-hidden="true" />
      กรอกรหัส 6 หลักจากแอป Google Authenticator ในโทรศัพท์ของคุณ รหัสเปลี่ยนทุก 30 วินาที
    </p>
    <form v-if="!useBackup" class="mt-5" @submit.prevent="submit(otp?.code)">
      <OtpInput ref="otp" :disabled="pending" :invalid="Boolean(error)" @input="error = ''" @complete="submit" />
      <p v-if="error" class="flex items-center gap-2 text-sm mt-3" style="color: var(--brand-700)" role="alert">
        <IconAlertCircle :size="18" aria-hidden="true" />{{ error }}
      </p>
      <p v-if="env.apiMode === 'mock'" class="text-sm text-2 mt-3">รหัสตัวอย่าง {{ POLICY.mockTwoFactorCode }}</p>
      <Button type="submit" label="ยืนยัน" class="w-full mt-5" :loading="pending" />
    </form>
    <form v-else data-test="backup-form" class="mt-5 flex flex-col gap-2" @submit.prevent="submitBackup">
      <label for="backup-code" class="text-sm font-medium">รหัสสำรอง (ใช้ได้รหัสละครั้ง)</label>
      <input id="backup-code" v-model="backupCode" data-test="backup-input" class="text-input num uppercase" autocomplete="one-time-code" placeholder="ABCD-EFGH" maxlength="9" @input="error = ''" />
      <p v-if="error" class="flex items-center gap-2 text-sm" style="color: var(--brand-700)" role="alert">
        <IconAlertCircle :size="18" aria-hidden="true" />{{ error }}
      </p>
      <Button type="submit" label="ยืนยันด้วยรหัสสำรอง" class="w-full mt-3" :loading="backupPending" />
    </form>
    <button v-if="isAdmin" type="button" data-test="use-backup" class="link-btn mt-4" @click="useBackup = !useBackup; error = ''">
      {{ useBackup ? 'กลับไปใช้รหัส 6 หลัก' : 'ใช้รหัสสำรอง' }}
    </button>
    <p v-else class="text-sm text-2 mt-4">ทำโทรศัพท์หายหรือเปลี่ยนเครื่อง ติดต่องานบุคลากรเพื่อรีเซ็ต</p>
    <button type="button" class="link-btn" @click="backToLogin">กลับไปหน้าเข้าสู่ระบบ</button>
  </AuthCard>
</template>

<style scoped>
.text-input { min-height: 48px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.link-btn { display: block; font-size: 0.875rem; color: var(--info-700); min-height: 44px; text-align: left; }
</style>
