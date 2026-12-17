<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import { IconAlertCircle, IconCopy, IconDeviceMobile } from '@tabler/icons-vue'
import Button from 'primevue/button'
import { env } from '@/config/env'
import { POLICY } from '@/config/policy'
import { useAuthStore } from '@/stores/auth'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { safeRedirect } from '@/utils/redirect'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import AuthCard from './AuthCard.vue'
import OtpInput from './OtpInput.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const state = ref('loading')
const setup = ref(null)
const qrSrc = ref('')
const otp = ref(null)
const error = ref('')
const backupCodes = ref([])
const copied = ref('')
const keyGroups = computed(() => (setup.value?.secret || '').match(/.{1,4}/g)?.join(' ') || '')

async function load() {
  state.value = 'loading'
  try {
    setup.value = await auth.startTwoFactorSetup()
    const svg = await QRCode.toString(setup.value.otpauthUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
    qrSrc.value = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)

async function copy(text, what) {
  try { await navigator.clipboard?.writeText(text); copied.value = what } catch { copied.value = '' }
}

const goOn = () => router.push(auth.nextLocation(safeRedirect(route.query.redirect)))

const { run: submit, pending } = useSubmitOnce(async (code) => {
  if (String(code || '').length !== 6) {
    error.value = 'กรอกรหัสให้ครบ 6 หลัก'
    return
  }
  const res = await auth.confirmTwoFactorSetup(code)
  if (!res.ok) {
    error.value = 'รหัสไม่ถูกต้อง ตรวจว่าสแกน QR ของหน้านี้แล้วลองใหม่'
    otp.value?.clear()
    return
  }
  if (res.backupCodes.length) backupCodes.value = res.backupCodes
  else await goOn()
})

function backToLogin() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <AuthCard title="ตั้งค่ายืนยันตัวตนสองชั้น">
    <template v-if="backupCodes.length">
      <p class="text-2">เก็บรหัสสำรองนี้ไว้ในที่ปลอดภัย ใช้แทนรหัส 6 หลักได้รหัสละครั้งเมื่อไม่มีโทรศัพท์ <strong>หน้านี้แสดงครั้งเดียว</strong></p>
      <ol data-test="backup-codes" class="codes num mt-4">
        <li v-for="c in backupCodes" :key="c">{{ c }}</li>
      </ol>
      <button type="button" class="link-btn" @click="copy(backupCodes.join('\n'), 'codes')"><IconCopy :size="16" class="inline mr-1" aria-hidden="true" />{{ copied === 'codes' ? 'คัดลอกแล้ว' : 'คัดลอกรหัสทั้งหมด' }}</button>
      <Button data-test="codes-saved" label="เก็บรหัสสำรองแล้ว ไปต่อ" class="w-full mt-4" @click="goOn" />
    </template>
    <template v-else>
      <p class="flex gap-2 text-2">
        <IconDeviceMobile :size="20" class="shrink-0 mt-1" aria-hidden="true" />
        ทุกบทบาทต้องใช้รหัส 6 หลักจากแอป Google Authenticator ทุกครั้งที่เข้าสู่ระบบ
      </p>
      <SkeletonBlock v-if="state === 'loading'" :lines="5" class="mt-4" />
      <ErrorState v-else-if="state === 'error'" class="mt-4" @retry="load" />
      <ol v-else class="steps mt-4">
        <li>ติดตั้งแอป <strong>Google Authenticator</strong> ในโทรศัพท์</li>
        <li>
          ในแอปกด + แล้วสแกน QR นี้
          <img data-test="qr" :src="qrSrc" alt="QR สำหรับเพิ่มบัญชีในแอปยืนยันตัวตน" width="184" height="184" class="qr" />
          <span class="block text-sm text-2">สแกนไม่ได้ ให้เลือก "ป้อนคีย์การตั้งค่า" แล้วพิมพ์</span>
          <span class="flex items-center gap-2 flex-wrap mt-1">
            <code data-test="manual-key" class="key num">{{ keyGroups }}</code>
            <button type="button" class="link-btn inline" @click="copy(setup.secret, 'key')"><IconCopy :size="16" class="inline mr-1" aria-hidden="true" />{{ copied === 'key' ? 'คัดลอกแล้ว' : 'คัดลอก' }}</button>
          </span>
          <span class="block text-sm text-2">ชื่อบัญชีในแอป: {{ setup.accountLabel }}</span>
        </li>
        <li>
          กรอกรหัส 6 หลักที่แอปแสดง
          <form class="mt-2" @submit.prevent="submit(otp?.code)">
            <OtpInput ref="otp" :disabled="pending" :invalid="Boolean(error)" @input="error = ''" @complete="submit" />
            <p v-if="error" class="flex items-center gap-2 text-sm mt-3" style="color: var(--brand-700)" role="alert">
              <IconAlertCircle :size="18" aria-hidden="true" />{{ error }}
            </p>
            <p v-if="env.apiMode === 'mock'" class="text-sm text-2 mt-3">รหัสตัวอย่าง {{ POLICY.mockTwoFactorCode }}</p>
            <Button type="submit" label="ยืนยันและเปิดใช้" class="w-full mt-4" :loading="pending" />
          </form>
        </li>
      </ol>
    </template>
    <button type="button" class="link-btn mt-2" @click="backToLogin">กลับไปหน้าเข้าสู่ระบบ</button>
  </AuthCard>
</template>

<style scoped>
.steps { list-style: decimal; padding-left: 1.25rem; display: flex; flex-direction: column; gap: 16px; }
.qr { display: block; margin: 10px 0; border: 1px solid var(--line); border-radius: var(--radius-control); background: #fff; }
.key { padding: 6px 10px; background: var(--surface-2); border-radius: var(--radius-control); letter-spacing: 0.08em; font-size: 1rem; }
.codes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; padding: 12px 16px 12px 2rem; background: var(--surface-2); border-radius: var(--radius-control); font-size: 1.05rem; letter-spacing: 0.05em; }
.link-btn { display: block; font-size: 0.875rem; color: var(--info-700); min-height: 44px; text-align: left; }
.link-btn.inline { display: inline-flex; align-items: center; }
</style>
