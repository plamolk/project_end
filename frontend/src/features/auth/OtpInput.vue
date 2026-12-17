<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'

// ช่องรหัส 6 หลัก (วางรหัสทั้งชุดได้ · ครบ 6 หลักส่งอัตโนมัติ)
const props = defineProps({ disabled: { type: Boolean, default: false }, invalid: { type: Boolean, default: false } })
const emit = defineEmits(['complete', 'input'])
const digits = ref(['', '', '', '', '', ''])
const boxes = ref([])
const code = computed(() => digits.value.join(''))

onMounted(() => boxes.value[0]?.focus())

function fill(from, text) {
  const chars = String(text).replace(/\D/g, '').slice(0, 6 - from).split('')
  if (!chars.length) {
    digits.value[from] = ''
    return
  }
  chars.forEach((c, i) => { digits.value[from + i] = c })
  nextTick(() => boxes.value[Math.min(from + chars.length, 5)]?.focus())
  if (code.value.length === 6) emit('complete', code.value)
}

function onInput(i, e) {
  emit('input')
  const value = e.target.value
  if (value.length > 1 && i === 0) digits.value = ['', '', '', '', '', '']
  fill(i, value)
  e.target.value = digits.value[i]
}

function onPaste(i, e) {
  e.preventDefault()
  fill(i, e.clipboardData?.getData('text') || '')
}

function onKeydown(i, e) {
  if (e.key === 'Backspace' && !digits.value[i] && i > 0) boxes.value[i - 1]?.focus()
  if (e.key === 'ArrowLeft' && i > 0) boxes.value[i - 1]?.focus()
  if (e.key === 'ArrowRight' && i < 5) boxes.value[i + 1]?.focus()
}

function clear() {
  digits.value = ['', '', '', '', '', '']
  nextTick(() => boxes.value[0]?.focus())
}

defineExpose({ clear, code })
</script>

<template>
  <fieldset class="border-0 p-0 m-0">
    <legend class="text-sm font-medium mb-2">รหัส 6 หลัก</legend>
    <div class="flex gap-2 justify-between">
      <input
        v-for="(d, i) in digits" :key="i" :ref="(el) => (boxes[i] = el)"
        data-test="otp" class="otp num" type="text" inputmode="numeric" pattern="[0-9]*" :autocomplete="i === 0 ? 'one-time-code' : 'off'"
        :maxlength="i === 0 ? 6 : 1" :value="d" :aria-label="`หลักที่ ${i + 1}`" :aria-invalid="props.invalid" :disabled="props.disabled"
        @input="onInput(i, $event)" @paste="onPaste(i, $event)" @keydown="onKeydown(i, $event)"
      />
    </div>
  </fieldset>
</template>

<style scoped>
.otp { width: 100%; max-width: 52px; height: 56px; text-align: center; font-size: 1.5rem; border: 1px solid var(--line-strong); border-radius: var(--radius-control); }
.otp:focus { outline: 2px solid var(--ink); outline-offset: 1px; border-color: var(--ink); }
.otp[aria-invalid='true'] { border-color: var(--brand-600); }
</style>
