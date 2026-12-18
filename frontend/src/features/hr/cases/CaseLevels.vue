<script setup>
import { CAPACITY_LABELS } from '@/constants/labels'
import StatusBadge from '@/components/StatusBadge.vue'
import { levelLabel } from '@/domain/groups'

defineProps({
  self: { type: Object, default: null },
  rows: { type: Array, required: true },
  type: { type: String, default: 'scale4' },
})
</script>

<template>
  <div data-test="case-levels" class="card overflow-x-auto">
    <table class="w-full text-sm" style="border-collapse: collapse">
      <caption class="text-left font-semibold px-4 pt-4 pb-2">ระดับที่ให้ในข้อนี้</caption>
      <thead>
        <tr style="background: var(--surface-2)">
          <th scope="col" class="px-4 py-2 text-left">ผู้ให้</th>
          <th scope="col" class="px-4 py-2 text-left">ระดับ</th>
          <th scope="col" class="px-4 py-2 text-left">ความเห็น</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-top: 1px solid var(--line)">
          <th scope="row" class="px-4 py-3 text-left font-normal">ครูให้ตนเอง</th>
          <td class="px-4 py-3 num whitespace-nowrap">{{ levelLabel(type, self?.level) || '—' }}</td>
          <td class="px-4 py-3">{{ self?.note || self?.description || '' }}</td>
        </tr>
        <tr v-for="r in rows" :key="r.assignmentId" style="border-top: 1px solid var(--line)">
          <th scope="row" class="px-4 py-3 text-left font-normal">
            <span class="block">ผู้ประเมินคนที่ {{ r.index }} · {{ r.name }}</span>
            <span class="block text-xs text-2">{{ CAPACITY_LABELS[r.capacity] }} · <StatusBadge kind="assignment" :value="r.status" /></span>
          </th>
          <td class="px-4 py-3 num whitespace-nowrap">{{ levelLabel(type, r.value?.level) || '—' }}</td>
          <td class="px-4 py-3">{{ r.value?.comment || '' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
