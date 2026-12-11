<script setup>
import { IconInbox } from '@tabler/icons-vue'
defineProps({
  title: { type: String, required: true },
  body: { type: String, default: '' },
  actionLabel: { type: String, default: '' },
  actionTo: { type: [String, Object], default: '' },
})
</script>

<template>
  <div class="card p-8 text-center">
    <IconInbox :size="36" class="mx-auto text-3" aria-hidden="true" />
    <h2 class="text-lg mt-3">{{ title }}</h2>
    <p v-if="body" class="text-2 mt-1 text-sm">{{ body }}</p>
    <RouterLink v-if="actionLabel && actionTo" :to="actionTo" class="inline-flex items-center justify-center mt-5 px-4 rounded-md text-white no-underline font-medium" style="background: var(--brand-600); min-height: 44px">{{ actionLabel }}</RouterLink>
    <slot />
  </div>
</template>
