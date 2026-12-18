<script setup>
import { COMPONENT_LABELS } from '@/constants/labels'
import LevelPicker from '@/components/LevelPicker.vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const props = defineProps({
  items: { type: Array, required: true },
  value: { type: Object, required: true },
  descriptions: { type: Array, default: () => [] },
  max: { type: Number, default: 4 },
  yesNo: { type: Boolean, default: false },
  fullScore: { type: Number, default: 10 },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:value'])
const entryOf = (id) => props.value[id] || { level: null, description: '', evidence: [] }
const set = (id, patch) => emit('update:value', { ...props.value, [id]: { ...entryOf(id), ...patch } })
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <p class="text-sm text-2">องค์ 3 · เต็ม {{ fullScore }} คะแนน ({{ items.length }} ข้อ)</p>
      <h2 class="text-xl font-semibold">{{ COMPONENT_LABELS.c3 }}</h2>
    </div>
    <article v-for="item in items" :key="item.id" data-test="c3-item" class="card p-5 sm:p-6 flex flex-col gap-3">
      <header>
        <p class="text-sm text-2">ข้อ {{ item.order }}</p>
        <p v-if="item.isPlaceholder" class="font-semibold text-2">[ข้อ {{ item.order }} · รอรายการจากแบบฟอร์มจริง] <span class="tag">รอรายการจากแบบฟอร์มจริง</span></p>
        <p v-else class="font-semibold">{{ item.text }}</p>
      </header>
      <VoiceTextarea :id="`c3-${item.id}`" label="คำอธิบายการปฏิบัติ" :rows="2" :model-value="entryOf(item.id).description" :readonly="readonly" @update:model-value="set(item.id, { description: $event })" />
      <EvidenceUploader :model-value="entryOf(item.id).evidence || []" :readonly="readonly" label="รูปหลักฐาน" @update:model-value="set(item.id, { evidence: $event })" />
      <LevelPicker :data-test="`c3-level-${item.order}`" :model-value="entryOf(item.id).level" :max="max" :yes-no="yesNo" :descriptions="descriptions" :readonly="readonly" :label="`ระดับ ข้อ ${item.order}`" @update:model-value="set(item.id, { level: $event })" />
    </article>
  </section>
</template>

<style scoped>
.tag { display: inline-block; margin-left: 6px; font-size: var(--fs-12); font-weight: 500; padding: 0 8px; border-radius: 999px; background: var(--warning-50); color: var(--warning-700); }
</style>
