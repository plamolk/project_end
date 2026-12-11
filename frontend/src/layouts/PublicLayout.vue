<script setup>
import logoUrl from '@/assets/brand/ovec-logo.svg'
import { COLLEGE_NAME, SYSTEM_NAME, LOGO_ALT } from '@/constants/labels'
</script>

<template>
  <div class="min-h-screen flex flex-col bg-white">
    <header style="border-bottom: 1px solid var(--line)">
      <div style="height: 4px; background: var(--brand-600)" aria-hidden="true" />
      <div class="flex items-center gap-3 px-4 mx-auto w-full" style="max-width: 960px; min-height: 64px">
        <img :src="logoUrl" :alt="LOGO_ALT" width="40" height="40" style="width: 40px; height: 40px" />
        <span class="flex flex-col leading-tight">
          <span class="font-semibold">{{ COLLEGE_NAME }}</span>
          <span class="text-xs text-2">{{ SYSTEM_NAME }}</span>
        </span>
      </div>
    </header>
    <main id="main" class="flex-1 px-4 py-6 mx-auto w-full" style="max-width: 960px">
      <slot />
    </main>
  </div>
</template>
