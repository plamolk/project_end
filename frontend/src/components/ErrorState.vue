<script setup>
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-vue'
defineProps({ message: { type: String, default: 'โหลดข้อมูลไม่สำเร็จ' } })
defineEmits(['retry'])
</script>

<template>
  <div class="card p-8 text-center" role="alert">
    <IconAlertTriangle :size="36" class="mx-auto" style="color: var(--warning-700)" aria-hidden="true" />
    <p class="mt-3">{{ message }}</p>
    <button type="button" class="inline-flex items-center gap-2 mt-4 px-4 rounded-md" style="min-height: 44px; border: 1px solid var(--line-strong)" @click="$emit('retry')">
      <IconRefresh :size="18" aria-hidden="true" />ลองใหม่
    </button>
  </div>
</template>
