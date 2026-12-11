<script setup>
import { IconCheck, IconLock } from '@tabler/icons-vue'
defineProps({ steps: { type: Array, required: true } })
</script>

<template>
  <ol class="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-4">
    <li v-for="(s, i) in steps" :key="i" class="card p-4 flex md:flex-col gap-3 md:gap-2" :aria-current="s.status === 'current' ? 'step' : undefined" :style="s.status === 'current' ? { borderColor: 'var(--brand-600)', boxShadow: 'inset 0 0 0 1px var(--brand-600)' } : {}">
      <span class="inline-flex items-center justify-center rounded-full shrink-0 text-sm font-semibold" style="width: 28px; height: 28px" :style="s.status === 'current' ? { background: 'var(--brand-600)', color: '#fff' } : s.status === 'done' ? { background: 'var(--success-50)', color: 'var(--success-700)' } : { background: 'var(--surface-2)', color: 'var(--text-2)' }">
        <IconCheck v-if="s.status === 'done'" :size="16" aria-hidden="true" />
        <IconLock v-else-if="s.status === 'locked'" :size="14" aria-hidden="true" />
        <template v-else>{{ i + 1 }}</template>
      </span>
      <div class="min-w-0">
        <p class="text-xs text-2">ขั้นที่ {{ i + 1 }}<span v-if="s.status === 'done'"> · เสร็จแล้ว</span><span v-else-if="s.status === 'current'"> · กำลังทำ</span><span v-else-if="s.status === 'locked'"> · ยังไม่เปิด</span></p>
        <component :is="s.to && s.status !== 'locked' ? 'RouterLink' : 'p'" :to="s.to" class="font-semibold no-underline step-link" style="color: var(--ink)">{{ s.label }}</component>
        <p class="text-sm mt-0.5" :style="{ color: s.status === 'current' ? 'var(--brand-700)' : 'var(--text-2)' }">{{ s.detail }}</p>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.step-link { display: inline-block; padding: 10px 0; margin: -10px 0; }
</style>
