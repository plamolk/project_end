<script setup>
import { computed } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import Button from 'primevue/button'
import { IconAlertCircle } from '@tabler/icons-vue'
import { formatScore } from '@/utils/format'
import StatusBadge from '@/components/StatusBadge.vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'
import SignaturePad from '@/components/SignaturePad.vue'

const props = defineProps({
  scores: { type: Object, required: true },
  grade: { type: Object, default: null },
  missing: { type: Number, default: 0 },
  comment: { type: String, default: '' },
  signature: { type: String, default: null },
  readonly: { type: Boolean, default: false },
  pending: { type: Boolean, default: false },
})
const emit = defineEmits(['update:comment', 'update:signature', 'confirm'])
const confirm = useConfirm()
// แถวตามหมวดของ PA (ชื่อหมวด คะแนนเต็ม) · คะแนนคิดจาก scoreSheet
const rows = computed(() => (props.scores?.groups || []).map((g) => ({ key: g.id, label: `องค์ ${g.component} ${g.name}`, full: g.fullScore, value: g.score })))
function ask() {
  confirm.require({
    header: 'ยืนยันส่งผล',
    message: 'ยืนยันแล้วแก้เองไม่ได้ แอดมินเท่านั้นที่แก้ได้',
    acceptLabel: 'ยืนยันส่งผล',
    rejectLabel: 'ยกเลิก',
    accept: () => emit('confirm'),
  })
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <h2 class="text-xl font-semibold">สรุปและยืนยัน</h2>
      <p v-if="missing" class="flex items-center gap-2 mt-3 p-3 rounded-md" style="background: var(--warning-50); color: var(--warning-700)" role="status">
        <IconAlertCircle :size="18" aria-hidden="true" />ยังให้คะแนนไม่ครบ ขาดอีก {{ missing }} ข้อ ส่วนสรุปจะเปิดเมื่อให้ครบทุกข้อ
      </p>
      <table v-else class="w-full text-sm mt-4" style="border-collapse: collapse">
        <caption class="sr-only">คะแนนที่คุณให้</caption>
        <tbody>
          <tr v-for="{ key, label, full, value } in rows" :key="key" style="border-bottom: 1px solid var(--line)">
            <th scope="row" class="py-2 pr-3 text-left font-normal">{{ label }}</th>
            <td class="py-2 text-right num">{{ formatScore(value) }} <span class="text-2">/ {{ full }}</span></td>
          </tr>
          <tr data-test="summary-total">
            <th scope="row" class="py-3 pr-3 text-left font-semibold">รวม</th>
            <td class="py-3 text-right num font-semibold" style="color: var(--brand-700)">{{ formatScore(scores.total) }} <span class="text-2 font-normal">/ 100</span> <StatusBadge v-if="grade" kind="grade" :value="grade.key" class="ml-2" /></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!missing" class="card p-5 sm:p-6 flex flex-col gap-4">
      <VoiceTextarea id="summary-comment" label="ความเห็นสรุปถึงครู" :rows="3" :model-value="comment" :readonly="readonly" @update:model-value="emit('update:comment', $event)" />
      <SignaturePad :model-value="signature" :readonly="readonly" label="ลายเซ็น (ใช้จากโปรไฟล์ หรือวาดใหม่)" @update:model-value="emit('update:signature', $event)" />
      <div v-if="!readonly" class="flex flex-col sm:flex-row sm:items-center gap-3">
        <Button data-test="confirm-result" label="ยืนยันส่งผล" :disabled="!signature || pending" :loading="pending" @click="ask" />
        <p v-if="!signature" class="text-sm text-2">ต้องมีลายเซ็นก่อนยืนยันผล</p>
      </div>
    </div>
  </section>
</template>
