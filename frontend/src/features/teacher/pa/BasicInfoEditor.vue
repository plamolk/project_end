<script setup>
import { STANDING_LABELS, TEACHING_TYPE_LABELS } from '@/constants/labels'

const props = defineProps({
  pa: { type: Object, required: true },
  signerName: { type: String, default: '' },
  lockedText: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update'])
const disabled = () => props.readonly || props.lockedText
</script>

<template>
  <section class="card p-5 sm:p-6">
    <h2 class="text-xl font-semibold">ข้อมูลเบื้องต้น</h2>
    <dl class="info mt-4">
      <dt>ปีงบประมาณ</dt>
      <dd class="num">{{ pa.fiscalYear }}</dd>
      <dt>วิทยฐานะ</dt>
      <dd>{{ STANDING_LABELS[pa.standing] }}</dd>
      <dt>ผู้ลงนามในข้อตกลง</dt>
      <dd>{{ signerName || '—' }} <span class="text-2 text-sm">(ผู้อำนวยการ)</span></dd>
    </dl>

    <fieldset class="mt-5 border-0 p-0 m-0">
      <legend class="font-medium mb-2">ลักษณะงานสอน</legend>
      <div class="flex flex-wrap gap-2">
        <label v-for="(label, key) in TEACHING_TYPE_LABELS" :key="key" class="choice" :class="{ on: pa.teachingType === key, off: disabled() }">
          <input type="radio" name="teachingType" class="sr-only" :value="key" :checked="pa.teachingType === key" :disabled="disabled()" @change="emit('update', { teachingType: key })" />
          {{ label }}
        </label>
      </div>
    </fieldset>

    <p class="text-sm text-2 mt-5 p-3 rounded-md" style="background: var(--surface-2)">
      ชุดตัวชี้วัดในข้อตกลงนี้มาจากวิทยฐานะ "{{ STANDING_LABELS[pa.standing] }}" ตามที่งานบุคลากรกำหนดไว้ ถ้าวิทยฐานะไม่ถูกต้อง ให้ติดต่อแอดมินก่อนเริ่มกรอก
    </p>
  </section>
</template>

<style scoped>
.info { display: grid; grid-template-columns: max-content 1fr; gap: 8px 20px; margin: 0; }
.info dt { color: var(--text-2); }
.info dd { margin: 0; }
@media (max-width: 480px) { .info { grid-template-columns: 1fr; gap: 2px; } .info dd { margin-bottom: 8px; } }
.choice { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); cursor: pointer; }
.choice.on { border-color: var(--brand-600); background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
.choice.off { cursor: default; opacity: 0.8; }
.choice:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
</style>
