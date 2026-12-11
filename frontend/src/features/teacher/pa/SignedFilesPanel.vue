<script setup>
import { useToast } from 'primevue/usetoast'
import { IconDownload } from '@tabler/icons-vue'
import { POLICY } from '@/config/policy'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const props = defineProps({
  pa: { type: Object, required: true },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update'])
const toast = useToast()

function downloadDraft() {
  toast.add({ severity: 'info', summary: 'ดาวน์โหลดร่าง PA1', detail: 'ตัวอย่าง: ไฟล์จริงสร้างโดยระบบหลังเชื่อม backend', life: 4000 })
}
</script>

<template>
  <section class="card p-5 sm:p-6 flex flex-col gap-5">
    <div>
      <h2 class="text-xl font-semibold">ไฟล์ PA ที่ลงนามแล้ว</h2>
      <p class="text-sm text-2 mt-1">ไม่บังคับก่อนส่ง PA1 ลงนามหลังส่งได้ แต่หน้าแรกจะเตือนจนกว่าจะแนบ</p>
    </div>
    <ol class="steps m-0 p-0 list-none">
      <li>
        <span class="n">1</span>
        <div>
          <p class="font-medium">ดาวน์โหลดร่าง PA1</p>
          <button type="button" data-test="download-draft" class="btn mt-2" @click="downloadDraft"><IconDownload :size="18" aria-hidden="true" />ดาวน์โหลดร่าง PA1 ไปลงนาม</button>
        </div>
      </li>
      <li><span class="n">2</span><p class="font-medium">ให้ผู้อำนวยการลงนามในเอกสาร</p></li>
      <li>
        <span class="n">3</span>
        <div class="flex-1 min-w-0">
          <p class="font-medium mb-2">สแกนหรือถ่ายรูปแล้วแนบกลับ</p>
          <EvidenceUploader :model-value="pa.signedFiles || []" :readonly="readonly" :limit-total="POLICY.maxSignedFiles" :allow-links="false" label="ไฟล์ที่ลงนามแล้ว" @update:model-value="emit('update', { signedFiles: $event })" />
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.steps { display: flex; flex-direction: column; gap: 16px; }
.steps li { display: flex; gap: 12px; align-items: flex-start; }
.n { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex-shrink: 0; border-radius: 999px; background: var(--surface-2); font-weight: 600; font-size: var(--fs-14); }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; }
.btn:hover { border-color: var(--ink); }
</style>
