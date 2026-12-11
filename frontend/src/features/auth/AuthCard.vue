<script setup>
import logoUrl from '@/assets/brand/ovec-logo.svg'
import { COLLEGE_NAME, SYSTEM_NAME, LOGO_ALT } from '@/constants/labels'
defineProps({ title: { type: String, default: '' }, wide: { type: Boolean, default: false } })
</script>

<template>
  <section class="card w-full p-6 sm:p-8" :style="{ maxWidth: wide ? '640px' : '440px' }" data-aos="fade-up">
    <header class="flex items-center gap-3 pb-5 mb-5" style="border-bottom: 1px solid var(--line)">
      <img :src="logoUrl" :alt="LOGO_ALT" width="52" height="52" />
      <div class="min-w-0">
        <p class="font-semibold leading-tight">{{ SYSTEM_NAME }}</p>
        <p class="text-sm text-2 leading-tight mt-1">{{ COLLEGE_NAME }}</p>
      </div>
    </header>
    <h1 v-if="title" class="text-2xl font-semibold mb-4">{{ title }}</h1>
    <slot />
  </section>
</template>
