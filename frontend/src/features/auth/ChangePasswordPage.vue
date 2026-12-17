<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconAlertCircle, IconEye, IconEyeOff, IconKey } from '@tabler/icons-vue'
import Button from 'primevue/button'
import { POLICY } from '@/config/policy'
import { passwordProblem } from '@/domain/password'
import { useAuthStore } from '@/stores/auth'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { safeRedirect } from '@/utils/redirect'
import AuthCard from './AuthCard.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const next = ref('')
const confirm = ref('')
const show = ref(false)
const error = ref('')

const { run: submit, pending } = useSubmitOnce(async () => {
  error.value = passwordProblem(next.value) || (next.value !== confirm.value ? 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' : '')
  if (error.value) return
  try {
    await auth.changePassword(next.value)
  } catch (e) {
    error.value = e?.code === 'VALIDATION' ? e.message : 'บันทึกไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองใหม่'
    return
  }
  await router.push(auth.nextLocation(safeRedirect(route.query.redirect)))
})

function backToLogin() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <AuthCard title="ตั้งรหัสผ่านใหม่">
    <p class="flex gap-2 text-2">
      <IconKey :size="20" class="shrink-0 mt-1" aria-hidden="true" />
      เข้าครั้งแรกหรือได้รหัสชั่วคราวจากงานบุคลากร ต้องตั้งรหัสผ่านของตัวเองก่อนใช้งาน
    </p>
    <ul class="text-sm text-2 mt-3 pl-5 list-disc">
      <li>ยาวอย่างน้อย {{ POLICY.passwordMinLength }} ตัว</li>
      <li>มีทั้งตัวอักษรและตัวเลข</li>
      <li>ไม่ซ้ำรหัสผ่านเดิม</li>
    </ul>
    <form data-test="password-form" class="mt-5 flex flex-col gap-4" novalidate @submit.prevent="submit">
      <label class="field">
        <span>รหัสผ่านใหม่</span>
        <span class="relative block">
          <input v-model="next" data-test="new-password" :type="show ? 'text' : 'password'" class="text-input pr-12" autocomplete="new-password" :aria-invalid="Boolean(error)" @input="error = ''" />
          <button type="button" class="eye" :aria-label="show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'" @click="show = !show">
            <component :is="show ? IconEyeOff : IconEye" :size="20" aria-hidden="true" />
          </button>
        </span>
      </label>
      <label class="field">
        <span>พิมพ์รหัสผ่านใหม่อีกครั้ง</span>
        <input v-model="confirm" data-test="confirm-password" :type="show ? 'text' : 'password'" class="text-input" autocomplete="new-password" @input="error = ''" />
      </label>
      <p v-if="error" data-test="password-error" class="flex items-center gap-2 text-sm" style="color: var(--brand-700)" role="alert">
        <IconAlertCircle :size="18" aria-hidden="true" /><span>{{ error }}</span>
      </p>
      <Button type="submit" label="บันทึกรหัสผ่าน" class="w-full" :loading="pending" />
    </form>
    <button type="button" class="link-btn mt-3" @click="backToLogin">กลับไปหน้าเข้าสู่ระบบ</button>
  </AuthCard>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.875rem; font-weight: 500; }
.text-input { min-height: 48px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; font-weight: 400; background: #fff; width: 100%; }
.text-input[aria-invalid='true'] { border-color: var(--brand-600); }
.eye { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; color: var(--text-2); }
.link-btn { display: block; font-size: 0.875rem; color: var(--info-700); min-height: 44px; text-align: left; }
</style>
