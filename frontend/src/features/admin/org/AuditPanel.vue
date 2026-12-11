<script setup>
import { onMounted, ref, watch } from 'vue'
import api from '@/api'
import { formatThaiDateTime } from '@/utils/format'
import ResponsiveTable from '@/components/ResponsiveTable.vue'

const props = defineProps({ refreshKey: { type: Number, default: 0 }, people: { type: Array, default: () => [] } })
const rows = ref([])
const filters = ref({ actorId: '', from: '', to: '' })
let seq = 0
async function load() {
  const mine = ++seq
  const res = await api.admin.listAudit(filters.value)
  if (mine === seq) rows.value = res
}
onMounted(load)
watch(filters, load, { deep: true })
watch(() => props.refreshKey, load)
const columns = [
  { key: 'at', label: 'วันเวลา' },
  { key: 'actorName', label: 'ผู้ทำ' },
  { key: 'detail', label: 'เหตุการณ์', primary: true },
]
</script>

<template>
  <section class="card p-5 sm:p-6" aria-labelledby="audit-title">
    <h2 id="audit-title" class="text-lg font-semibold">ประวัติการใช้งาน</h2>
    <div class="flex flex-wrap gap-3 mt-3 mb-4">
      <label class="field"><span>ผู้ทำ</span>
        <select v-model="filters.actorId" data-test="audit-actor" class="text-input"><option value="">ทุกคน</option><option v-for="p in people" :key="p.id" :value="p.id">{{ p.name }}</option></select>
      </label>
      <label class="field"><span>ตั้งแต่วันที่</span><input v-model="filters.from" type="date" class="text-input" /></label>
      <label class="field"><span>ถึงวันที่</span><input v-model="filters.to" type="date" class="text-input" /></label>
    </div>
    <div data-test="audit">
      <ResponsiveTable :columns="columns" :rows="rows" caption="ประวัติการใช้งาน" empty-text="ไม่มีเหตุการณ์ในช่วงนี้">
        <template #cell-at="{ row }"><span class="whitespace-nowrap">{{ formatThaiDateTime(row.at) }}</span></template>
      </ResponsiveTable>
    </div>
  </section>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
</style>
