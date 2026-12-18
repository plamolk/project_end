<script setup>
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import { IconArrowRight } from '@tabler/icons-vue'
import api from '@/api'
import { CAPACITY_LABELS } from '@/constants/labels'
import { formatScore } from '@/utils/format'

const props = defineProps({
  row: { type: Object, required: true },
  items: { type: Array, required: true },
  pending: { type: Boolean, default: false },
  serverError: { type: String, default: '' },
})
const emit = defineEmits(['save', 'cancel'])

const itemRef = ref('')
const newValue = ref('')
const reason = ref('')
const reasonError = ref('')
const preview = ref(null)
const previewError = ref('')

const item = computed(() => props.items.find((i) => i.ref === itemRef.value) || null)
const oldValue = computed(() => {
  if (!item.value) return null
  const s = props.row.levels
  const [part, ...rest] = itemRef.value.split(':')
  return s[part]?.[rest.join(':')]?.level ?? null
})
const levelOptions = computed(() => {
  if (!item.value) return []
  if (item.value.yesNo) return [{ value: 1, text: 'มี' }, { value: 0, text: 'ไม่มี' }]
  return Array.from({ length: item.value.max }, (_, i) => ({ value: i + 1, text: `ระดับ ${i + 1}` }))
})
const groups = computed(() => [
  { label: 'องค์ 1', items: props.items.filter((i) => i.ref.startsWith('c1:')) },
  { label: 'องค์ 2', items: props.items.filter((i) => i.ref.startsWith('c2:')) },
  { label: 'องค์ 3', items: props.items.filter((i) => i.ref.startsWith('c3:')) },
])

watch(itemRef, () => { newValue.value = ''; preview.value = null })
watch([itemRef, newValue], async () => {
  preview.value = null
  previewError.value = ''
  if (!itemRef.value || !newValue.value) return
  try {
    preview.value = await api.admin.previewScoreEdit({ assignmentId: props.row.assignmentId, itemRef: itemRef.value, newValue: Number(newValue.value) })
  } catch (e) {
    previewError.value = e.message
  }
})

function submit() {
  reasonError.value = reason.value.trim() ? '' : 'กรอกเหตุผลก่อนบันทึก'
  if (reasonError.value || !itemRef.value || !newValue.value) return
  emit('save', { assignmentId: props.row.assignmentId, itemRef: itemRef.value, newValue: Number(newValue.value), reason: reason.value })
}
</script>

<template>
  <form class="card p-5 sm:p-6 flex flex-col gap-4" style="border-color: var(--brand-600)" @submit.prevent="submit">
    <div>
      <p class="text-sm text-2">แก้คะแนนของผู้ประเมิน</p>
      <h3 class="text-lg font-semibold">{{ row.evaluatorName }} <span class="text-sm font-normal text-2">· {{ CAPACITY_LABELS[row.capacity] }}</span></h3>
    </div>
    <label class="field"><span>รายการที่จะแก้</span>
      <select v-model="itemRef" data-test="edit-item" class="text-input">
        <option value="">เลือกรายการ</option>
        <optgroup v-for="g in groups" :key="g.label" :label="g.label">
          <option v-for="i in g.items" :key="i.ref" :value="i.ref">{{ i.label }}</option>
        </optgroup>
      </select>
    </label>
    <div class="grid gap-3 grid-cols-2">
      <label class="field"><span>คะแนนเดิม</span><input class="text-input num" :value="oldValue ?? '—'" readonly /></label>
      <label class="field"><span>คะแนนใหม่</span>
        <select v-model="newValue" data-test="edit-new" class="text-input" :disabled="!item">
          <option value="">เลือกระดับ</option>
          <option v-for="o in levelOptions" :key="o.value" :value="String(o.value)" :disabled="o.value === oldValue">{{ o.text }}</option>
        </select>
      </label>
    </div>
    <label class="field"><span>เหตุผล (บังคับ)</span>
      <textarea v-model="reason" data-test="edit-reason" rows="3" class="text-input py-2" :aria-invalid="Boolean(reasonError)" aria-describedby="reason-error" @input="reasonError = ''" />
      <small v-if="reasonError" id="reason-error" data-test="reason-error" style="color: var(--brand-700)" role="alert">{{ reasonError }}</small>
    </label>

    <div v-if="preview" data-test="edit-preview" class="preview">
      <p class="font-semibold text-sm">ผลกระทบก่อนบันทึก</p>
      <p>รวมของผู้ประเมินคนนี้ <span class="num">{{ formatScore(preview.evaluatorTotal.before) }}</span> <IconArrowRight :size="14" class="inline" aria-label="เป็น" /> <strong class="num">{{ formatScore(preview.evaluatorTotal.after) }}</strong></p>
      <p v-if="preview.finalTotal.before !== null">คะแนนสุดท้ายของครู <span class="num">{{ formatScore(preview.finalTotal.before) }}</span> <IconArrowRight :size="14" class="inline" aria-label="เป็น" /> <strong class="num">{{ formatScore(preview.finalTotal.after) }}</strong></p>
      <p v-if="preview.grade.before">ระดับ {{ preview.grade.before === preview.grade.after ? `${preview.grade.after} (ไม่เปลี่ยน)` : `${preview.grade.before} → ${preview.grade.after}` }}</p>
    </div>
    <p v-if="previewError || serverError" class="text-sm" style="color: var(--brand-700)" role="alert">{{ previewError || serverError }}</p>
    <p class="text-xs text-2">ระบบไม่แจ้งเตือนครูหรือผู้ประเมินเมื่อแก้คะแนน แต่บันทึกประวัติไว้ทุกครั้ง</p>
    <div class="flex justify-end gap-2">
      <Button type="button" label="ยกเลิก" text severity="secondary" @click="emit('cancel')" />
      <Button type="submit" data-test="edit-save" label="บันทึกการแก้ไข" :loading="pending" />
    </div>
  </form>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.text-input[readonly] { background: var(--surface-2); }
.text-input[aria-invalid='true'] { border-color: var(--brand-600); }
.preview { display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border-radius: var(--radius-control); background: var(--info-50); color: var(--info-700); font-size: var(--fs-14); }
</style>
