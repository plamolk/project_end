<script setup>
defineProps({ lines: { type: Number, default: 3 } })
</script>

<template>
  <div class="card p-5" aria-busy="true" aria-label="กำลังโหลด">
    <div v-for="i in lines" :key="i" data-test="skeleton-line" class="rounded mb-3 last:mb-0 skeleton" :style="{ height: '14px', width: `${100 - (i % 3) * 18}%` }" />
  </div>
</template>

<style scoped>
.skeleton { background: var(--surface-2); }
@media (prefers-reduced-motion: no-preference) {
  .skeleton { animation: pulse 1.4s ease-in-out infinite; }
}
@keyframes pulse { 50% { opacity: 0.55; } }
</style>
