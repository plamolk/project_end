<script setup>
import { computed, ref } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { IconPlus, IconTrash, IconSparkles } from '@tabler/icons-vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const props = defineProps({
  indicator: { type: Object, required: true },
  entries: { type: Array, default: () => [] },
  lockedText: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:entries'])
const confirm = useConfirm()

const newId = () => `pe-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const blankOf = (id) => ({ id, indicatorId: props.indicator.id, tasks: '', outcomes: '', indicatorText: '', evidence: [] })
// รายการว่างที่ยังไม่บันทึก (กรอกช่องใดช่องหนึ่งแล้วจึงกลายเป็นรายการจริง)
const blank = ref(blankOf(newId()))
const textLocked = computed(() => props.readonly || props.lockedText)
const list = computed(() => (props.entries.length || textLocked.value ? props.entries : [blank.value]))

function patch(entryId, change) {
  const exists = props.entries.some((e) => e.id === entryId)
  if (!exists) {
    emit('update:entries', [{ ...blank.value, ...change }])
    blank.value = blankOf(newId())
    return
  }
  emit('update:entries', props.entries.map((e) => (e.id === entryId ? { ...e, ...change } : e)))
}

function appendSuggestion(entry, text) {
  const current = (entry.indicatorText || '').trim()
  patch(entry.id, { indicatorText: current ? `${current}\n${text}` : text })
}

function addEntry() {
  const base = props.entries.length ? props.entries : [blank.value]
  emit('update:entries', [...base, blankOf(newId())])
  if (!props.entries.length) blank.value = blankOf(newId())
}

function removeEntry(index) {
  confirm.require({
    header: `ลบรายการที่ ${index + 1}`,
    message: 'ข้อความและหลักฐานในรายการนี้จะถูกลบออกจากข้อตกลง',
    acceptLabel: 'ลบรายการ',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => emit('update:entries', props.entries.filter((_, i) => i !== index)),
  })
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <p class="text-sm text-2">ตัวชี้วัด {{ indicator.code }}</p>
      <h2 class="text-xl font-semibold">{{ indicator.title }}</h2>
      <div data-test="standard-description" class="mt-4 p-4 rounded-md text-sm" style="background: var(--surface-2)">
        <p class="font-semibold mb-1">คำอธิบายตามมาตรฐาน</p>
        <p>{{ indicator.description }}</p>
      </div>
      <p v-if="indicator.evidenceRequired" class="text-sm mt-3" style="color: var(--warning-700)">ข้อนี้งานบุคลากรกำหนดให้ต้องแนบหลักฐานก่อนส่ง</p>
    </div>

    <p v-if="!list.length" class="card p-5 text-2">ไม่มีรายการในข้อนี้</p>

    <article v-for="(entry, i) in list" :key="entry.id" class="card p-5 sm:p-6 flex flex-col gap-4" :aria-label="`รายการที่ ${i + 1} จาก ${list.length}`">
      <header class="flex items-center justify-between gap-2">
        <h3 class="font-semibold">รายการที่ {{ i + 1 }} จาก {{ list.length }}</h3>
        <button v-if="!textLocked && entries.length && (entries.length > 1 || entries.some((e) => e.id === entry.id))" type="button" data-test="remove-entry" class="icon-text" @click="removeEntry(i)">
          <IconTrash :size="18" aria-hidden="true" />ลบรายการ
        </button>
      </header>
      <VoiceTextarea data-test="field-tasks" :id="`${entry.id}-tasks`" label="งาน (Tasks)" :model-value="entry.tasks" :readonly="textLocked" placeholder="งานที่จะทำในปีงบนี้" @update:model-value="patch(entry.id, { tasks: $event })" />
      <VoiceTextarea data-test="field-outcomes" :id="`${entry.id}-outcomes`" label="ผลลัพธ์ (Outcomes)" :model-value="entry.outcomes" :readonly="textLocked" placeholder="ผลที่จะเกิดกับผู้เรียน" @update:model-value="patch(entry.id, { outcomes: $event })" />
      <div class="flex flex-col gap-2">
        <VoiceTextarea data-test="field-indicator" :id="`${entry.id}-indicator`" label="ตัวชี้วัด (Indicators)" :model-value="entry.indicatorText" :readonly="textLocked" placeholder="เช่น ผู้เรียนร้อยละ 70 ..." @update:model-value="patch(entry.id, { indicatorText: $event })" />
        <div v-if="!textLocked && indicator.suggestions?.length" class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-2 inline-flex items-center gap-1"><IconSparkles :size="14" aria-hidden="true" />ตัวชี้วัดจากมาตรฐาน กดเพื่อเพิ่มต่อท้าย</span>
          <button v-for="s in indicator.suggestions" :key="s" type="button" data-test="suggestion" class="chip" @click="appendSuggestion(entry, s)">{{ s }}</button>
        </div>
      </div>
      <EvidenceUploader :model-value="entry.evidence || []" :readonly="readonly" @update:model-value="patch(entry.id, { evidence: $event })" />
    </article>

    <button v-if="!textLocked" type="button" data-test="add-entry" class="add-btn" @click="addEntry">
      <IconPlus :size="18" aria-hidden="true" />เพิ่มรายการในข้อ {{ indicator.code }}
    </button>
  </section>
</template>

<style scoped>
.chip { min-height: 44px; padding: 4px 14px; border-radius: 999px; border: 1px solid var(--line-strong); background: #fff; font-size: var(--fs-14); text-align: left; }
.chip:hover { border-color: var(--brand-600); background: var(--brand-50); }
.icon-text { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border-radius: var(--radius-control); color: var(--text-2); font-size: var(--fs-14); }
.icon-text:hover { background: var(--surface-2); color: var(--brand-700); }
.add-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 48px; padding: 0 16px; border: 1px dashed var(--line-strong); border-radius: var(--radius-card); background: #fff; }
.add-btn:hover { border-color: var(--brand-600); color: var(--brand-700); }
</style>
