<script setup>
import { formatScore } from '@/utils/format'
import KpiCard from '@/components/KpiCard.vue'
defineProps({
  scores: { type: Object, required: true },
  rated: { type: Object, required: true },
  totalLabel: { type: String, default: 'รวมประเมินตนเอง' },
})
</script>

<template>
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
    <KpiCard data-test="kpi-c1" label="องค์ 1" :value="formatScore(scores.c1)" :suffix="`/ ${scores.full?.c1 ?? 80}`" :hint="`ประเมินแล้ว ${rated.c1} / ${rated.c1Total} ข้อ`" />
    <KpiCard data-test="kpi-c2" label="องค์ 2" :value="formatScore(scores.c2)" :suffix="`/ ${scores.full?.c2 ?? 10}`" :hint="rated.c2Total && rated.c2 === rated.c2Total ? 'เลือกระดับแล้ว' : 'ยังไม่เลือกระดับ'" :aos-delay="40" />
    <KpiCard data-test="kpi-c3" label="องค์ 3" :value="formatScore(scores.c3)" :suffix="`/ ${scores.full?.c3 ?? 10}`" :hint="`ประเมินแล้ว ${rated.c3} / ${rated.c3Total} ข้อ`" :aos-delay="80" />
    <KpiCard data-test="kpi-total" :label="totalLabel" :value="formatScore(scores.total)" suffix="/ 100" emphasis :aos-delay="120" />
  </div>
</template>
