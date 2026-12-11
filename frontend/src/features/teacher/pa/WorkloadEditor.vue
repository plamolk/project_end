<script setup>
import { computed, ref } from 'vue'
import SelectButton from 'primevue/selectbutton'
import { IconPlus, IconTrash } from '@tabler/icons-vue'
import { semestersOf } from '@/domain/fiscal'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const props = defineProps({
  pa: { type: Object, required: true },
  category: { type: String, required: true },
  lockedText: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update'])

const semesters = computed(() => semestersOf(props.pa.fiscalYear))
const semester = ref(semestersOf(props.pa.fiscalYear)[0])
const semesterOptions = computed(() => semesters.value.map((s) => ({ label: `ภาคเรียน ${s}`, value: s })))
const indicator = computed(() => props.pa.indicators.find((i) => i.part === 'workload' && i.code === props.category))
const textReadonly = computed(() => props.readonly || props.lockedText)

const rows = computed(() => props.pa.workload.filter((r) => r.semester === semester.value && r.categoryCode === props.category))
const sum = (list) => Math.round(list.reduce((a, r) => a + (Number(r.hours) || 0), 0) * 10) / 10
const categoryTotal = computed(() => sum(rows.value))
const semesterTotal = computed(() => sum(props.pa.workload.filter((r) => r.semester === semester.value)))

const newId = () => `wl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function setRow(id, patch) {
  emit('update', { workload: props.pa.workload.map((r) => (r.id === id ? { ...r, ...patch } : r)) })
}
function setHours(id, raw) {
  const n = raw === '' ? null : Number(raw)
  setRow(id, { hours: n === null || Number.isNaN(n) ? null : Math.min(60, Math.max(0, n)) })
}
function addRow() {
  emit('update', { workload: [...props.pa.workload, { id: newId(), semester: semester.value, categoryCode: props.category, title: '', detail: '', hours: null }] })
}
function removeRow(id) {
  emit('update', { workload: props.pa.workload.filter((r) => r.id !== id) })
}
const evidence = computed({
  get: () => props.pa.workloadEvidence?.[semester.value] || [],
  set: (list) => emit('update', { workloadEvidence: { ...(props.pa.workloadEvidence || {}), [semester.value]: list } }),
})
</script>

<template>
  <section class="card p-5 sm:p-6">
    <p class="text-sm text-2">ภาระงาน หมวด {{ category }}</p>
    <h2 class="text-xl font-semibold">{{ indicator?.title }}</h2>

    <div class="mt-4">
      <SelectButton v-model="semester" :options="semesterOptions" option-label="label" option-value="value" :allow-empty="false" aria-label="เลือกภาคเรียน" />
    </div>

    <div class="mt-4">
      <div class="wl-head" aria-hidden="true">
        <span>รายการ</span><span>ห้อง / รายละเอียด</span><span class="text-right">ชม./สัปดาห์</span><span />
      </div>
      <p v-if="!rows.length" class="text-sm text-2 py-4">ยังไม่มีรายการในภาคเรียนนี้</p>
      <ul class="m-0 p-0 list-none">
        <li v-for="(r, i) in rows" :key="r.id" class="wl-row">
          <label class="wl-cell">
            <span class="wl-label">รายการ</span>
            <input data-test="wl-title" type="text" :value="r.title" :readonly="textReadonly" :aria-label="`รายการ แถวที่ ${i + 1}`" placeholder="เช่น วิชา..." @input="setRow(r.id, { title: $event.target.value })" />
          </label>
          <label class="wl-cell">
            <span class="wl-label">ห้อง / รายละเอียด</span>
            <input data-test="wl-detail" type="text" :value="r.detail" :readonly="textReadonly" :aria-label="`ห้องหรือรายละเอียด แถวที่ ${i + 1}`" placeholder="เช่น ปวช.2/1" @input="setRow(r.id, { detail: $event.target.value })" />
          </label>
          <label class="wl-cell">
            <span class="wl-label">ชม./สัปดาห์</span>
            <input data-test="wl-hours" class="num text-right" type="number" inputmode="decimal" min="0" max="60" step="0.5" :value="r.hours ?? ''" :readonly="textReadonly" :aria-label="`ชั่วโมงต่อสัปดาห์ แถวที่ ${i + 1}`" @input="setHours(r.id, $event.target.value)" />
          </label>
          <button v-if="!textReadonly" type="button" class="icon-btn" :aria-label="`ลบแถวที่ ${i + 1}`" @click="removeRow(r.id)"><IconTrash :size="18" aria-hidden="true" /></button>
          <span v-else />
        </li>
      </ul>
      <button v-if="!textReadonly" type="button" data-test="wl-add" class="add-btn mt-2" @click="addRow"><IconPlus :size="18" aria-hidden="true" />เพิ่มแถว</button>
    </div>

    <div data-test="wl-total" class="totals mt-4" aria-live="polite">
      <span>รวมหมวดนี้ <strong class="num">{{ categoryTotal }}</strong> ชม./สัปดาห์</span>
      <span>รวมทุกหมวดในภาคเรียน {{ semester }} <strong class="num">{{ semesterTotal }}</strong> ชม./สัปดาห์</span>
    </div>

    <div class="mt-6 pt-5" style="border-top: 1px solid var(--line)">
      <EvidenceUploader v-model="evidence" :readonly="readonly" :label="`หลักฐานภาระงาน ภาคเรียน ${semester} (แนบครั้งเดียวใช้ทุกหมวด เช่น ตารางสอน)`" />
    </div>
  </section>
</template>

<style scoped>
.wl-head, .wl-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 180px) 110px 44px; gap: 8px; align-items: center; }
.wl-head { font-size: var(--fs-12); color: var(--text-2); font-weight: 600; padding-bottom: 6px; border-bottom: 1px solid var(--line); }
.wl-row { padding: 8px 0; border-bottom: 1px solid var(--line); }
.wl-label { display: none; }
.wl-cell input { width: 100%; min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
.wl-cell input[readonly] { background: var(--surface-2); border-color: var(--line); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-control); color: var(--text-2); }
.icon-btn:hover { background: var(--surface-2); color: var(--brand-700); }
.add-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px dashed var(--line-strong); border-radius: var(--radius-control); }
.add-btn:hover { border-color: var(--brand-600); color: var(--brand-700); }
.totals { display: flex; flex-wrap: wrap; gap: 8px 24px; padding: 12px 14px; border-radius: var(--radius-control); background: var(--surface-2); font-size: var(--fs-14); }
@media (max-width: 767px) {
  .wl-head { display: none; }
  .wl-row { grid-template-columns: 1fr 1fr; padding: 12px; margin-bottom: 8px; border: 1px solid var(--line); border-radius: var(--radius-card); }
  .wl-row .wl-cell:first-child { grid-column: 1 / -1; }
  .wl-label { display: block; font-size: var(--fs-12); color: var(--text-2); margin-bottom: 2px; }
  .wl-row .icon-btn { justify-self: end; grid-column: 1 / -1; }
}
</style>
