<script setup>
import { IconLock } from '@tabler/icons-vue'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
</script>

<template>
  <section class="card p-8 text-center max-w-xl mx-auto mt-8">
    <IconLock :size="40" class="mx-auto text-3" aria-hidden="true" />
    <h1 class="text-2xl mt-3">ไม่มีสิทธิ์เข้าหน้านี้</h1>
    <p class="text-2 mt-2">บทบาทที่ใช้อยู่ไม่มีสิทธิ์ดูข้อมูลนี้ ถ้าคิดว่าควรมีสิทธิ์ ติดต่อแอดมินของวิทยาลัย</p>
    <RouterLink :to="auth.homePath" class="inline-flex items-center justify-center mt-6 px-4 rounded-md text-white no-underline" style="background: var(--brand-600); min-height: 44px">กลับหน้าแรก</RouterLink>
  </section>
</template>
