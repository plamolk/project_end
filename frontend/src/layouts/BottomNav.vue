<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { bottomNavFor } from '@/router/nav'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const items = computed(() => bottomNavFor(auth.currentRole))
const isActive = (to) => route.path === to || route.path.startsWith(`${to}/`)
</script>

<template>
  <nav data-test="bottom-nav" aria-label="เมนูหลัก" class="fixed bottom-0 inset-x-0 z-40 bg-white grid grid-cols-4" style="border-top: 1px solid var(--line); padding-bottom: env(safe-area-inset-bottom)">
    <RouterLink v-for="item in items" :key="item.to" :to="item.to" class="flex flex-col items-center justify-center gap-1 no-underline text-xs" :style="{ minHeight: '60px', color: isActive(item.to) ? 'var(--brand-700)' : 'var(--text-2)', fontWeight: isActive(item.to) ? 600 : 400 }" :aria-current="isActive(item.to) ? 'page' : undefined">
      <component :is="item.icon" :size="22" aria-hidden="true" />
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>
