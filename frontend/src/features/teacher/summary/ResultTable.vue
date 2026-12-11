<script setup>
import { computed } from 'vue'
import { formatScore } from '@/utils/format'

const props = defineProps({
  self: { type: Object, default: null },
  evaluators: { type: Object, default: null },
})
const ROWS = [
  { key: 'c1Part1', label: 'องค์ 1 ตอนที่ 1 ตัวชี้วัด 15 ข้อ', full: 60, sub: true },
  { key: 'c1Part2', label: 'องค์ 1 ตอนที่ 2 ประเด็นท้าทาย', full: 20, sub: true },
  { key: 'c1', label: 'องค์ 1 รวม', full: 80 },
  { key: 'c2', label: 'องค์ 2 การมีส่วนร่วมในการพัฒนาการศึกษา', full: 10 },
  { key: 'c3', label: 'องค์ 3 วินัย คุณธรรม จริยธรรม จรรยาบรรณ', full: 10 },
  { key: 'total', label: 'รวม', full: 100, total: true },
]
const evalHead = computed(() => (props.evaluators ? `ผู้ประเมิน (เฉลี่ย ${props.evaluators.count} คน)` : 'ผู้ประเมิน'))
</script>

<template>
  <div class="card overflow-x-auto">
    <table class="w-full text-sm" style="border-collapse: collapse">
      <caption class="sr-only">ตารางเทียบคะแนนตนเองกับผู้ประเมิน</caption>
      <thead>
        <tr style="background: var(--surface-2)">
          <th scope="col" class="px-4 py-3 text-left">รายการ</th>
          <th scope="col" class="px-4 py-3 text-right">ตนเอง</th>
          <th scope="col" class="px-4 py-3 text-right">{{ evalHead }}</th>
          <th scope="col" class="px-4 py-3 text-right">เต็ม</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in ROWS" :key="r.key" :data-test="r.total ? 'row-total' : `row-${r.key}`" :class="{ total: r.total }" style="border-top: 1px solid var(--line)">
          <th scope="row" class="px-4 py-3 text-left font-normal" :class="{ 'pl-8 text-2': r.sub, 'font-semibold': r.total }">{{ r.label }}</th>
          <td class="px-4 py-3 text-right num">{{ self ? formatScore(self[r.key]) : '—' }}</td>
          <td class="px-4 py-3 text-right num">{{ evaluators ? formatScore(evaluators.average[r.key]) : '—' }}</td>
          <td class="px-4 py-3 text-right num text-2">{{ r.full }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.total { background: var(--brand-50); }
.total td, .total th { font-weight: 600; color: var(--brand-700); }
</style>
