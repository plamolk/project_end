<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: Number, default: null },
  max: { type: Number, default: 4 },
  // หมวดชนิด มี/ไม่มี: มี = 1, ไม่มี = 0
  yesNo: { type: Boolean, default: false },
  descriptions: { type: Array, default: () => [] },
  compareLevel: { type: Number, default: null },
  compareLabel: { type: String, default: 'ครูให้ตนเอง' },
  readonly: { type: Boolean, default: false },
  label: { type: String, required: true },
  name: { type: String, default: () => `level-${Math.random().toString(36).slice(2, 8)}` },
})
const emit = defineEmits(['update:modelValue'])

const options = computed(() => (props.yesNo
  ? [{ value: 1, text: 'มี' }, { value: 0, text: 'ไม่มี' }]
  : Array.from({ length: props.max }, (_, i) => ({ value: i + 1, text: String(i + 1) }))))
const has = (v) => typeof v === 'number'
// คำอธิบายระดับทางการใช้ได้เฉพาะเมื่อเขียนไว้สำหรับสเกลนี้ (จำนวนข้อความ = จำนวนระดับ)
const texts = computed(() => (!props.yesNo && props.descriptions.length === props.max ? props.descriptions : []))
const chosenText = computed(() => (props.modelValue ? texts.value[props.modelValue - 1] || '' : ''))
const diff = computed(() => (has(props.modelValue) && has(props.compareLevel) ? Math.abs(props.modelValue - props.compareLevel) : 0))
const diffText = computed(() => (props.yesNo ? 'ต่างจากที่ครูให้ตนเอง' : `ต่างจากที่ครูให้ตนเอง ${diff.value} ระดับ`))

function choose(level) {
  if (props.readonly || level === props.modelValue || !options.value.some((o) => o.value === level)) return
  emit('update:modelValue', level)
}

function onKey(e) {
  if (props.readonly) return
  const values = options.value.map((o) => o.value)
  const i = values.indexOf(props.modelValue)
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); choose(values[Math.min(values.length - 1, i + 1)]) }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); choose(values[Math.max(0, i - 1)]) }
}
</script>

<template>
  <fieldset class="m-0 p-0 border-0 min-w-0" @keydown="onKey">
    <legend class="font-semibold mb-2 p-0">{{ label }}</legend>
    <div class="flex flex-wrap gap-2" role="radiogroup" :aria-label="label">
      <label v-for="o in options" :key="o.value" class="level" :class="{ selected: modelValue === o.value, readonly }">
        <input type="radio" class="sr-only" :name="name" :value="o.value" :checked="modelValue === o.value" :disabled="readonly && modelValue !== o.value" @change="choose(o.value)" />
        <span class="num text-lg font-semibold">{{ o.text }}</span>
        <span v-if="compareLevel === o.value" class="compare">{{ compareLabel }}</span>
      </label>
    </div>
    <p v-if="chosenText" class="text-sm mt-2" style="color: var(--brand-700)">ระดับ {{ modelValue }} · {{ chosenText }}</p>
    <p v-if="diff" class="text-sm mt-1" style="color: var(--warning-700)">{{ diffText }}</p>
  </fieldset>
</template>

<style scoped>
.level {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 56px;
  min-height: 52px;
  padding: 6px 10px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-control);
  background: var(--surface);
  cursor: pointer;
}
.level:hover { border-color: var(--ink); }
.level.selected { background: var(--brand-600); border-color: var(--brand-600); color: #fff; }
.level.readonly { cursor: default; }
.level.readonly:not(.selected):hover { border-color: var(--line-strong); }
.level:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.compare { font-size: 10px; line-height: 1.2; margin-top: 2px; color: var(--text-2); }
.level.selected .compare { color: #fff; }
</style>
