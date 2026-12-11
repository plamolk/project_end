<script setup>
import { POSITION_LABELS } from '@/constants/labels'
defineProps({ leadership: { type: Array, required: true }, candidates: { type: Array, required: true }, error: { type: String, default: '' } })
const emit = defineEmits(['save'])
const ORDER = ['director', 'deputy_academic', 'deputy_planning', 'deputy_resources', 'deputy_student_affairs']
</script>

<template>
  <section class="card p-5 sm:p-6" aria-labelledby="lead-title">
    <h2 id="lead-title" class="text-lg font-semibold">ผู้บริหาร</h2>
    <p class="text-sm text-2 mt-1">ผู้บริหาร 5 ตำแหน่งเป็นผู้บังคับบัญชาและผู้ประเมินของครูทุกคน ผู้อำนวยการเป็นผู้ลงนามใน PA1</p>
    <ul class="m-0 mt-4 p-0 list-none flex flex-col gap-3">
      <li v-for="pos in ORDER" :key="pos" class="grid gap-1 sm:grid-cols-[260px_minmax(0,1fr)] sm:items-center">
        <label :for="`leader-${pos}`" class="text-sm font-semibold">{{ POSITION_LABELS[pos] }}</label>
        <select :id="`leader-${pos}`" :data-test="`leader-${pos}`" class="text-input" :value="leadership.find((l) => l.id === pos)?.userId || ''" @change="emit('save', pos, $event.target.value || null)">
          <option value="">ว่าง</option>
          <option v-for="c in candidates" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </li>
    </ul>
    <p v-if="error" class="text-sm mt-3" style="color: var(--brand-700)" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
</style>
