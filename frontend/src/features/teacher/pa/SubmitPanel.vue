<script setup>
import { computed } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import Button from 'primevue/button'
import { IconCircleCheck, IconAlertCircle, IconChevronRight } from '@tabler/icons-vue'
import { formatThaiDateTime } from '@/utils/format'

const props = defineProps({
  pa: { type: Object, required: true },
  missing: { type: Array, required: true },
  basePath: { type: String, required: true },
  readonly: { type: Boolean, default: false },
  pending: { type: Boolean, default: false },
  salaryPath: { type: String, default: '/me/salary' },
})
const emit = defineEmits(['submit'])
const confirm = useConfirm()

const submitted = computed(() => props.pa.status === 'submitted')
const reason = computed(() => {
  if (props.readonly) return 'เลยวันปิดรับแล้ว ส่งไม่ได้'
  if (props.missing.length) return `ยังขาด ${props.missing.length} รายการ กรอกให้ครบ 22 รายการก่อนส่ง`
  return ''
})

function ask() {
  confirm.require({
    header: 'ยืนยันส่ง PA1',
    message: 'หลังส่ง ยังแก้ข้อความได้จนกว่าผู้ประเมินคนแรกจะเริ่มให้คะแนน และหน้าประเมินเลื่อนขั้นจะเปิดให้ประเมินตนเอง',
    acceptLabel: 'ยืนยันส่ง',
    rejectLabel: 'ยกเลิก',
    accept: () => emit('submit'),
  })
}
</script>

<template>
  <section class="card p-5 sm:p-6 flex flex-col gap-4">
    <h2 class="text-xl font-semibold">ส่ง PA1</h2>

    <div v-if="submitted" class="flex items-start gap-3 p-4 rounded-md" style="background: var(--success-50); color: var(--success-700)" role="status">
      <IconCircleCheck :size="22" class="shrink-0" aria-hidden="true" />
      <div>
        <p class="font-semibold">ส่ง PA1 แล้ว</p>
        <p class="text-sm">เมื่อ {{ formatThaiDateTime(pa.submittedAt) }}</p>
        <RouterLink :to="salaryPath" class="inline-flex items-center gap-1 mt-2 font-medium" style="min-height: 44px">ไปประเมินเลื่อนขั้นเงินเดือน<IconChevronRight :size="16" aria-hidden="true" /></RouterLink>
      </div>
    </div>

    <template v-else>
      <div v-if="missing.length">
        <p class="font-medium">รายการที่ยังไม่ครบ</p>
        <ul class="m-0 mt-2 p-0 list-none card">
          <li v-for="m in missing" :key="m.key" data-test="missing-item" class="miss">
            <RouterLink :to="`${basePath}/${m.key}`" class="flex items-center gap-2 no-underline" style="min-height: 44px; color: var(--ink)">
              <IconAlertCircle :size="18" class="shrink-0" style="color: var(--warning-700)" aria-hidden="true" />
              <span class="flex-1">{{ m.label }}</span>
              <span class="text-xs text-2">{{ m.status === 'missing_evidence' ? 'ยังไม่มีหลักฐานที่ต้องแนบ' : 'ยังไม่กรอก' }}</span>
              <IconChevronRight :size="16" class="text-3" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
      </div>
      <p v-else class="flex items-center gap-2" style="color: var(--success-700)"><IconCircleCheck :size="20" aria-hidden="true" />กรอกครบ 22 รายการแล้ว พร้อมส่ง</p>

      <div class="flex flex-col sm:flex-row sm:items-center gap-3">
        <Button data-test="submit-pa" label="ส่ง PA1" :disabled="Boolean(reason) || pending" :loading="pending" :aria-describedby="reason ? 'submit-reason' : undefined" @click="ask" />
        <p v-if="reason" id="submit-reason" class="text-sm text-2">{{ reason }}</p>
      </div>
    </template>
  </section>
</template>

<style scoped>
.miss { padding: 0 16px; }
.miss + .miss { border-top: 1px solid var(--line); }
</style>
