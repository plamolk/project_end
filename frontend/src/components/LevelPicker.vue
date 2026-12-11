<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: Number, default: null },
  max: { type: Number, default: 4 },
  descriptions: { type: Array, default: () => [] },
  compareLevel: { type: Number, default: null },
  compareLabel: { type: String, default: 'ครูให้ตนเอง' },
  readonly: { type: Boolean, default: false },
  label: { type: String, required: true },
  name: { type: String, default: () => `level-${Math.random().toString(36).slice(2, 8)}` },
})
const emit = defineEmits(['update:modelValue'])

const levels = computed(() => Array.from({ length: props.max }, (_, i) => i + 1))
const chosenText = computed(() => (props.modelValue ? props.descriptions[props.modelValue - 1] : ''))
const diff = computed(() => (props.modelValue && props.compareLevel ? Math.abs(props.modelValue - props.compareLevel) : 0))

function choose(level) {
  if (props.readonly || level < 1 || level > props.max || level === props.modelValue) return
  emit('update:modelValue', level)
}

function onKey(e) {
  if (props.readonly) return
  const current = props.modelValue || 0
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); choose(Math.min(props.max, current + 1)) }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); choose(Math.max(1, current - 1)) }
}
</script>

<template>
  <fieldset class="m-0 p-0 border-0 min-w-0" @keydown="onKey">
    <legend class="font-semibold mb-2 p-0">{{ label }}</legend>
    <div class="flex flex-wrap gap-2" role="radiogroup" :aria-label="label">
      <label v-for="lv in levels" :key="lv" class="level" :class="{ selected: modelValue === lv, readonly }">
        <input type="radio" class="sr-only" :name="name" :value="lv" :checked="modelValue === lv" :disabled="readonly && modelValue !== lv" @change="choose(lv)" />
        <span class="num text-lg font-semibold">{{ lv }}</span>
        <span v-if="compareLevel === lv" class="compare">{{ compareLabel }}</span>
      </label>
    </div>
    <p v-if="chosenText" class="text-sm mt-2" style="color: var(--brand-700)">ระดับ {{ modelValue }} · {{ chosenText }}</p>
    <p v-if="diff" class="text-sm mt-1" style="color: var(--warning-700)">ต่างจากที่ครูให้ตนเอง {{ diff }} ระดับ</p>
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
