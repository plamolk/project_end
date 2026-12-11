<script setup>
import { IconUserOff } from '@tabler/icons-vue'
import { useAuthStore } from '@/stores/auth'
import AuthCard from './AuthCard.vue'
const auth = useAuthStore()
</script>

<template>
  <AuthCard>
    <div class="text-center">
      <IconUserOff :size="40" class="mx-auto text-3" aria-hidden="true" />
      <h1 class="text-2xl font-semibold mt-3">ไม่พบบัญชีนี้ในระบบ</h1>
      <p v-if="auth.notFoundEmail" class="mt-2"><span class="text-2">อีเมล</span> <strong class="break-all">{{ auth.notFoundEmail }}</strong></p>
      <p class="text-2 mt-2">ระบบนี้ไม่มีการสมัครเอง ให้ติดต่อแอดมินของวิทยาลัยเพื่อเพิ่มบัญชี แล้วเข้าสู่ระบบด้วยอีเมลเดิมอีกครั้ง</p>
      <RouterLink to="/login" class="inline-flex items-center justify-center mt-6 px-4 rounded-md text-white no-underline" style="background: var(--brand-600); min-height: 44px">กลับไปหน้าเข้าสู่ระบบ</RouterLink>
    </div>
  </AuthCard>
</template>
