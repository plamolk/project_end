<script setup>
import { computed } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { IconPlus, IconTrash } from '@tabler/icons-vue'
import { COMPONENT_LABELS } from '@/constants/labels'
import LevelPicker from '@/components/LevelPicker.vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const props = defineProps({
  value: { type: Object, required: true },
  descriptions: { type: Array, default: () => [] },
  max: { type: Number, default: 5 },
  yesNo: { type: Boolean, default: false },
  fullScore: { type: Number, default: 10 },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:value'])
const confirm = useConfirm()
// เกณฑ์ทางการ 1–5 ใช้ได้เมื่อหมวดยังเป็นสเกล 1–5 (งานบุคลากรเปลี่ยนชนิดหมวดได้)
const criteria = computed(() => (!props.yesNo && props.descriptions.length === props.max ? props.descriptions : []))
const pickerLabel = computed(() => (props.yesNo ? 'ระดับทั้งองค์ (มี / ไม่มี)' : `ระดับทั้งองค์ (1–${props.max} ตามร้อยละของงานที่สำเร็จ)`))
const pointsOf = (level) => Math.round((level / props.max) * props.fullScore * 100) / 100
const newId = () => `c2-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const tasks = () => props.value.tasks || []

const set = (patch) => emit('update:value', { ...props.value, ...patch })
const setTask = (id, patch) => set({ tasks: tasks().map((t) => (t.id === id ? { ...t, ...patch } : t)) })
const addTask = () => set({ tasks: [...tasks(), { id: newId(), title: '', orderRef: '', result: '', evidence: [] }] })
function removeTask(i) {
  confirm.require({
    header: `ลบงานที่ ${i + 1}`,
    message: 'ข้อมูลและหลักฐานของงานนี้จะถูกลบ',
    acceptLabel: 'ลบงาน',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => set({ tasks: tasks().filter((_, k) => k !== i) }),
  })
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <p class="text-sm text-2">องค์ 2 · เต็ม {{ fullScore }} คะแนน</p>
      <h2 class="text-xl font-semibold">{{ COMPONENT_LABELS.c2 }}</h2>
      <p class="text-sm text-2 mt-1">งานที่ได้รับมอบหมายนอกเหนือจาก PA1 เพิ่มได้หลายรายการ</p>
    </div>

    <article v-for="(t, i) in value.tasks || []" :key="t.id" class="card p-5 sm:p-6 flex flex-col gap-3">
      <header class="flex items-center justify-between gap-2">
        <h3 class="font-semibold">งานที่ {{ i + 1 }}</h3>
        <button v-if="!readonly" type="button" class="icon-text" @click="removeTask(i)"><IconTrash :size="18" aria-hidden="true" />ลบงาน</button>
      </header>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex flex-col gap-1">
          <span class="font-semibold text-sm">ชื่องาน</span>
          <input type="text" class="text-input" :value="t.title" :readonly="readonly" @input="setTask(t.id, { title: $event.target.value })" />
        </label>
        <label class="flex flex-col gap-1">
          <span class="font-semibold text-sm">อ้างอิงคำสั่ง</span>
          <input type="text" class="text-input" :value="t.orderRef" :readonly="readonly" placeholder="เช่น คำสั่งวิทยาลัยที่ .../2570" @input="setTask(t.id, { orderRef: $event.target.value })" />
        </label>
      </div>
      <VoiceTextarea :id="`c2-result-${t.id}`" label="ผลการปฏิบัติงาน" :rows="3" :model-value="t.result" :readonly="readonly" @update:model-value="setTask(t.id, { result: $event })" />
      <EvidenceUploader :model-value="t.evidence || []" :readonly="readonly" @update:model-value="setTask(t.id, { evidence: $event })" />
    </article>
    <p v-if="!(value.tasks || []).length" class="card p-5 text-sm text-2">ยังไม่มีงานที่ได้รับมอบหมาย</p>
    <button v-if="!readonly" type="button" class="add-btn" @click="addTask"><IconPlus :size="18" aria-hidden="true" />เพิ่มงานที่ได้รับมอบหมาย</button>

    <div class="card p-5 sm:p-6 flex flex-col gap-3">
      <LevelPicker data-test="c2-level" :model-value="value.level ?? null" :max="max" :yes-no="yesNo" :descriptions="descriptions" :readonly="readonly" :label="pickerLabel" @update:model-value="set({ level: $event })" />
      <p v-if="typeof value.level === 'number'" data-test="c2-points" class="num font-semibold">= {{ pointsOf(value.level) }} คะแนน</p>
      <details v-if="criteria.length" class="text-sm text-2">
        <summary class="cursor-pointer" style="min-height: 44px; display: flex; align-items: center">ดูเกณฑ์ระดับ</summary>
        <ol class="m-0 pl-5">
          <li v-for="(d, i) in criteria" :key="i">ระดับ {{ i + 1 }}: {{ d }} ({{ pointsOf(i + 1) }} คะแนน)</li>
        </ol>
      </details>
    </div>
  </section>
</template>

<style scoped>
.text-input { width: 100%; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; }
.text-input[readonly] { background: var(--surface-2); border-color: var(--line); }
.icon-text { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border-radius: var(--radius-control); color: var(--text-2); font-size: var(--fs-14); }
.icon-text:hover { background: var(--surface-2); color: var(--brand-700); }
.add-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 48px; padding: 0 16px; border: 1px dashed var(--line-strong); border-radius: var(--radius-card); background: #fff; }
.add-btn:hover { border-color: var(--brand-600); color: var(--brand-700); }
</style>
