<script setup>
import { IconMenu2, IconShieldCheck } from '@tabler/icons-vue'
import logoUrl from '@/assets/brand/ovec-logo.svg'
import NotificationBell from './NotificationBell.vue'
import UserMenu from './UserMenu.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { COLLEGE_NAME, SYSTEM_NAME, LOGO_ALT } from '@/constants/labels'

defineProps({ showMenuButton: { type: Boolean, default: false } })
const auth = useAuthStore()
const ui = useUiStore()
</script>

<template>
  <header class="sticky top-0 z-40 bg-white" style="border-bottom: 1px solid var(--line)">
    <div style="height: 4px; background: var(--brand-600)" aria-hidden="true" />
    <div class="flex items-center gap-2 px-2 sm:px-4" style="min-height: 60px">
      <button v-if="showMenuButton" type="button" class="inline-flex items-center justify-center rounded-md hover:bg-[var(--surface-2)]" style="width: 44px; height: 44px" aria-label="เปิดเมนู" @click="ui.openDrawer()">
        <IconMenu2 :size="22" aria-hidden="true" />
      </button>
      <RouterLink :to="auth.homePath" class="flex items-center gap-3 no-underline min-w-0" style="color: var(--ink)">
        <img :src="logoUrl" :alt="LOGO_ALT" width="40" height="40" class="shrink-0" style="width: 40px; height: 40px" />
        <span class="flex flex-col min-w-0 leading-tight">
          <span class="font-semibold truncate">{{ SYSTEM_NAME }}</span>
          <span class="text-xs text-2 truncate">{{ COLLEGE_NAME }}</span>
        </span>
      </RouterLink>
      <span class="flex-1" />
      <span v-if="auth.currentRole === 'admin' && auth.twoFactorPassed" class="hidden md:inline-flex items-center gap-1 text-xs px-2 py-1 rounded" style="background: var(--success-50); color: var(--success-700)">
        <IconShieldCheck :size="16" aria-hidden="true" />ยืนยัน 2 ขั้นตอนแล้ว
      </span>
      <NotificationBell />
      <UserMenu />
    </div>
  </header>
</template>
