<script setup>
import { CAPACITY_LABELS } from '@/constants/labels'
import { formatScore, formatThaiDateTime } from '@/utils/format'
import StatusBadge from '@/components/StatusBadge.vue'

defineProps({ data: { type: Object, required: true } })
</script>

<template>
  <section data-test="case-overview" class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <p class="text-sm text-2">ภาพรวม · ปีงบประมาณ {{ data.round.label }}</p>
      <h2 class="text-xl font-semibold">{{ data.teacher.name }}</h2>
      <p class="text-sm text-2">{{ [data.teacher.departmentName && `แผนก${data.teacher.departmentName}`, data.teacher.standingLabel].filter(Boolean).join(' · ') }}</p>
      <dl class="info mt-4">
        <dt>PA1</dt>
        <dd><StatusBadge kind="pa" :value="data.pa.status" /> <span v-if="data.pa.submittedAt" class="text-sm text-2">ส่งเมื่อ {{ formatThaiDateTime(data.pa.submittedAt) }}</span></dd>
        <dt>แบบเลื่อนขั้น</dt>
        <dd><StatusBadge kind="salary" :value="data.evaluation.status" /> <span v-if="data.evaluation.submittedAt" class="text-sm text-2">ส่งเมื่อ {{ formatThaiDateTime(data.evaluation.submittedAt) }}</span></dd>
        <dt>ไฟล์ PA ที่ลงนาม</dt>
        <dd class="text-sm">{{ (data.pa.signedFiles || []).length ? `แนบแล้ว ${data.pa.signedFiles.length} ไฟล์` : 'ยังไม่แนบ' }}</dd>
      </dl>
    </div>

    <div class="card overflow-x-auto">
      <table class="w-full text-sm" style="border-collapse: collapse; min-width: 560px">
        <caption class="sr-only">คะแนนรายผู้ประเมินของ {{ data.teacher.name }}</caption>
        <thead>
          <tr style="background: var(--surface-2)">
            <th scope="col" class="px-4 py-3 text-left">ผู้ประเมิน</th>
            <th scope="col" class="px-4 py-3 text-left">สถานะ</th>
            <th scope="col" class="px-4 py-3 text-right">องค์ 1</th>
            <th scope="col" class="px-4 py-3 text-right">องค์ 2</th>
            <th scope="col" class="px-4 py-3 text-right">องค์ 3</th>
            <th scope="col" class="px-4 py-3 text-right">รวม</th>
          </tr>
        </thead>
        <tbody>
          <tr data-test="case-self" style="border-top: 1px solid var(--line)">
            <th scope="row" class="px-4 py-3 text-left font-normal">ครูประเมินตนเอง</th>
            <td class="px-4 py-3"><StatusBadge kind="salary" :value="data.evaluation.status" /></td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.selfTotals?.c1) }}</td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.selfTotals?.c2) }}</td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.selfTotals?.c3) }}</td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.selfTotals?.total) }}</td>
          </tr>
          <tr v-for="e in data.evaluators" :key="e.assignmentId" data-test="case-evaluator-row" style="border-top: 1px solid var(--line)">
            <th scope="row" class="px-4 py-3 text-left font-normal">
              <span class="block">ผู้ประเมินคนที่ {{ e.index }} · {{ e.name }}</span>
              <span class="block text-xs text-2">{{ CAPACITY_LABELS[e.capacity] }}</span>
            </th>
            <td class="px-4 py-3"><StatusBadge kind="assignment" :value="e.status" /></td>
            <td class="px-4 py-3 text-right num">{{ e.status === 'pending' ? '—' : formatScore(e.totals.c1) }}</td>
            <td class="px-4 py-3 text-right num">{{ e.status === 'pending' ? '—' : formatScore(e.totals.c2) }}</td>
            <td class="px-4 py-3 text-right num">{{ e.status === 'pending' ? '—' : formatScore(e.totals.c3) }}</td>
            <td class="px-4 py-3 text-right num">{{ e.status === 'pending' ? '—' : formatScore(e.totals.total) }}</td>
          </tr>
          <tr data-test="case-average" style="border-top: 2px solid var(--line-strong); background: var(--brand-50)">
            <th scope="row" class="px-4 py-3 text-left">
              {{ data.averageComplete ? 'คะแนนสุดท้าย (เฉลี่ยผู้ประเมินทุกคน)' : `เฉลี่ยจากผู้ประเมินที่ยืนยันแล้ว ${data.evaluators.filter((e) => e.status === 'confirmed').length} จาก ${data.evaluators.length} คน (ยังไม่ครบ)` }}
            </th>
            <td class="px-4 py-3"><StatusBadge v-if="data.grade && data.averageComplete" kind="grade" :value="data.grade.key" /></td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.average?.c1) }}</td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.average?.c2) }}</td>
            <td class="px-4 py-3 text-right num">{{ formatScore(data.average?.c3) }}</td>
            <td class="px-4 py-3 text-right num font-semibold" style="color: var(--brand-700)">{{ formatScore(data.average?.total) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="data.evaluators.some((e) => e.summaryComment)" class="card p-5 sm:p-6">
      <h3 class="font-semibold mb-2">ความเห็นสรุปของผู้ประเมิน</h3>
      <ul class="m-0 p-0 list-none flex flex-col gap-3">
        <li v-for="e in data.evaluators.filter((x) => x.summaryComment)" :key="e.assignmentId">
          <p class="text-sm font-semibold">ผู้ประเมินคนที่ {{ e.index }} · {{ e.name }}</p>
          <p>{{ e.summaryComment }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.info { display: grid; grid-template-columns: max-content 1fr; gap: 8px 20px; margin: 0; align-items: center; }
.info dt { color: var(--text-2); font-size: var(--fs-14); }
.info dd { margin: 0; }
@media (max-width: 480px) { .info { grid-template-columns: 1fr; gap: 2px; } .info dd { margin-bottom: 8px; } }
</style>
