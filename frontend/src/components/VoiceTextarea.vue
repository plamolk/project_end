<script setup>
import { computed } from 'vue'
import { IconMicrophone, IconPlayerStop } from '@tabler/icons-vue'
import { useSpeech } from '@/composables/useSpeech'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, required: true },
  id: { type: String, required: true },
  rows: { type: Number, default: 4 },
  readonly: { type: Boolean, default: false },
  placeholder: { type: String, default: '' },
  hint: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const speech = useSpeech()
const MESSAGES = {
  not_allowed: 'ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน เปิดสิทธิ์ในเบราว์เซอร์แล้วลองใหม่',
  no_speech: 'ไม่ได้ยินเสียง ลองพูดใหม่อีกครั้ง',
  network: 'แปลงเสียงไม่ได้ ตรวจสอบอินเทอร์เน็ต',
  other: 'ใช้การพูดแทนพิมพ์ไม่ได้ในตอนนี้ พิมพ์ตามปกติได้',
}
const errorText = computed(() => (speech.error.value ? MESSAGES[speech.error.value] : ''))

function append(text) {
  if (!text) return
  const current = props.modelValue || ''
  emit('update:modelValue', current.trim() ? `${current.replace(/\s+$/, '')} ${text}` : text)
}

function toggle() {
  if (speech.listening.value) speech.stop()
  else speech.start(append)
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <div class="flex items-end justify-between gap-2">
      <label :for="id" class="font-semibold text-sm">{{ label }}</label>
      <button v-if="speech.supported && !readonly" type="button" data-test="mic" class="mic inline-flex items-center gap-1 rounded-md px-3 text-sm shrink-0" :class="{ on: speech.listening.value }" :aria-pressed="speech.listening.value" :aria-describedby="`${id}-status`" @click="toggle">
        <component :is="speech.listening.value ? IconPlayerStop : IconMicrophone" :size="16" aria-hidden="true" />
        {{ speech.listening.value ? 'หยุดฟัง' : 'กดพูด' }}
      </button>
    </div>
    <p v-if="hint" class="text-xs text-2">{{ hint }}</p>
    <textarea :id="id" class="field" :rows="rows" :value="modelValue" :readonly="readonly" :placeholder="placeholder" @input="emit('update:modelValue', $event.target.value)" />
    <div :id="`${id}-status`" aria-live="polite">
      <p v-if="speech.listening.value" class="listening text-sm rounded-md px-3 py-2">
        กำลังฟัง… <span v-if="speech.interim.value">"{{ speech.interim.value }}"</span>
        <span class="text-xs block">ข้อความจะต่อท้ายในช่อง กดหยุดฟังเมื่อพูดจบ</span>
      </p>
      <p v-if="errorText" class="text-sm" style="color: var(--brand-700)">{{ errorText }}</p>
    </div>
  </div>
</template>

<style scoped>
.field {
  width: 100%;
  font: inherit;
  line-height: 1.6;
  color: var(--ink);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-control);
  padding: 10px 12px;
  resize: vertical;
  background: #fff;
}
.field:focus { outline: 2px solid var(--ink); outline-offset: 1px; }
.field[readonly] { background: var(--surface-2); color: var(--text-2); }
.mic { min-height: 44px; border: 1px solid var(--brand-100); color: var(--brand-700); background: #fff; }
.mic:hover { background: var(--brand-50); }
.mic.on { background: var(--brand-600); border-color: var(--brand-600); color: #fff; }
.listening { background: var(--brand-50); color: var(--brand-700); }
</style>
