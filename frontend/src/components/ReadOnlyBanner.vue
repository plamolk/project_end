<script setup>
import { IconLock } from '@tabler/icons-vue'
defineProps({ message: { type: String, required: true } })
</script>

<template>
  <div role="status" class="flex items-start gap-2 rounded-md px-4 py-3 mb-4 text-sm" style="background: var(--surface-2); border: 1px solid var(--line)">
    <IconLock :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />
    <span>{{ message }}</span>
  </div>
</template>
