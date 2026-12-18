<script setup>
import { computed, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { IconAlertCircle, IconInfoCircle } from '@tabler/icons-vue'
import { STANDING_LABELS, STANDING_ORDER } from '@/constants/labels'
import { formatThaiDate } from '@/utils/format'

const props = defineProps({
  visible: { type: Boolean, default: false },
  hasOpenRound: { type: Boolean, default: false },
  suggest: { type: Object, default: () => ({ fiscalYear: 2570, number: 2 }) },
  error: { type: String, default: '' },
  pending: { type: Boolean, default: false },
})
const emit = defineEmits(['update:visible', 'submit'])

const g = (fy) => Number(fy) - 543
const datesOf = (fy, n) => (Number(n) === 1 ? [`${g(fy) - 1}-10-01`, `${g(fy)}-03-31`] : [`${g(fy)}-04-01`, `${g(fy)}-09-30`])
const form = ref({})
function reset() {
  const [, end] = datesOf(props.suggest.fiscalYear, props.suggest.number)
  const evalEnd = new Date(`${end}T00:00:00Z`); evalEnd.setUTCDate(evalEnd.getUTCDate() + 15)
  form.value = { fiscalYear: props.suggest.fiscalYear, number: props.suggest.number, teacherDeadline: end, evaluatorDeadline: evalEnd.toISOString().slice(0, 10), standings: ['none', 'professional'] }
}
watch(() => props.visible, (v) => { if (v) reset() }, { immediate: true })
const range = computed(() => datesOf(form.value.fiscalYear, form.value.number))
function toggleStanding(key, on) {
  const s = new Set(form.value.standings)
  on ? s.add(key) : s.delete(key)
  form.value.standings = STANDING_ORDER.filter((k) => s.has(k))
}
</script>

<template>
  <Dialog :visible="visible" modal header="เปิดรอบประเมินใหม่" :style="{ width: 'min(560px, 95vw)' }" @update:visible="emit('update:visible', $event)">
    <form class="flex flex-col gap-4" @submit.prevent="emit('submit', { ...form })">
      <p v-if="hasOpenRound" class="flex items-start gap-2 text-sm p-3 rounded-md" style="background: var(--warning-50); color: var(--warning-700)">
        <IconAlertCircle :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />ตอนนี้มีรอบที่เปิดอยู่ ต้องปิดรอบเดิมก่อนจึงเปิดรอบใหม่ได้
      </p>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="field"><span>ปีงบประมาณ</span><input v-model.number="form.fiscalYear" type="number" inputmode="numeric" class="text-input" min="2560" max="2600" /></label>
        <fieldset class="field border-0 p-0 m-0">
          <legend class="font-semibold text-sm mb-1">รอบ</legend>
          <div class="flex gap-2">
            <label v-for="n in [1, 2]" :key="n" class="choice" :class="{ on: Number(form.number) === n }"><input v-model.number="form.number" type="radio" name="round-number" class="sr-only" :value="n" />รอบ {{ n }}</label>
          </div>
        </fieldset>
      </div>
      <p class="text-sm text-2">ช่วงรอบ: {{ formatThaiDate(range[0], 'long') }} – {{ formatThaiDate(range[1], 'long') }}</p>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="field"><span>วันปิดรับของครู</span><input v-model="form.teacherDeadline" type="date" class="text-input" required /></label>
        <label class="field"><span>วันปิดการประเมินของผู้ประเมิน</span><input v-model="form.evaluatorDeadline" type="date" class="text-input" required /></label>
      </div>
      <fieldset class="border-0 p-0 m-0">
        <legend class="font-semibold text-sm mb-1">วิทยฐานะที่เปิดในรอบนี้</legend>
        <div class="flex flex-col">
          <label v-for="k in STANDING_ORDER" :key="k" class="check"><input type="checkbox" :checked="form.standings?.includes(k)" @change="toggleStanding(k, $event.target.checked)" />{{ STANDING_LABELS[k] }}</label>
        </div>
      </fieldset>
      <p class="flex items-start gap-2 text-sm text-2"><IconInfoCircle :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />ระบบจะใส่ผู้อำนวยการเป็นประธานกรรมการให้ครูทุกคน (รอบ 2 ใช้กรรมการชุดเดิมจากรอบ 1) แล้วตั้งเลขานุการและกรรมการได้ที่ "จัดการกรรมการ"</p>
      <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-2">
        <Button type="button" label="ยกเลิก" severity="secondary" text @click="emit('update:visible', false)" />
        <Button type="submit" data-test="open-round-submit" label="เปิดรอบ" :loading="pending" />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; width: 100%; }
.choice { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); cursor: pointer; }
.choice.on { border-color: var(--brand-600); background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
.choice:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: var(--fs-14); cursor: pointer; }
.check input { width: 20px; height: 20px; accent-color: var(--brand-600); }
</style>
