<script setup>
import { ref } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { IconDatabaseExport, IconDownload, IconRestore } from '@tabler/icons-vue'
import api from '@/api'
import { formatThaiDateTime } from '@/utils/format'

const props = defineProps({ backup: { type: Object, required: true } })
const emit = defineEmits(['changed'])
const confirm = useConfirm()
const toast = useToast()
const busy = ref(false)
const restoreOpen = ref(false)
const typed = ref('')

async function backupNow() {
  busy.value = true
  try { await api.admin.runBackup(); toast.add({ severity: 'success', summary: 'สำรองข้อมูลแล้ว', life: 2500 }); emit('changed') } finally { busy.value = false }
}
function download() { toast.add({ severity: 'info', summary: 'ดาวน์โหลดไฟล์สำรอง', detail: 'ตัวอย่าง: ไฟล์จริงสร้างโดยระบบหลังเชื่อม backend', life: 4000 }) }
function askRestore() {
  confirm.require({
    header: 'กู้คืนข้อมูล (ขั้นที่ 1 จาก 2)',
    message: 'การกู้คืนจะเขียนทับข้อมูลปัจจุบันทั้งหมดด้วยข้อมูลจากสำรองล่าสุด ข้อมูลที่แก้หลังเวลาสำรองจะหายไป',
    acceptLabel: 'ไปขั้นถัดไป',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => { typed.value = ''; restoreOpen.value = true },
  })
}
async function restore() {
  await api.admin.restoreBackup()
  restoreOpen.value = false
  toast.add({ severity: 'info', summary: 'กู้คืนข้อมูล', detail: 'ตัวอย่าง: การกู้คืนจริงทำโดยระบบหลังเชื่อม backend', life: 4000 })
  emit('changed')
}
</script>

<template>
  <section class="card p-5 sm:p-6" aria-labelledby="backup-title">
    <h2 id="backup-title" class="text-lg font-semibold">สำรองและกู้คืน</h2>
    <p class="text-sm text-2 mt-1">ระบบสำรองอัตโนมัติทุกคืน · ผลประเมินต้องเก็บไว้อย่างน้อย 4 รอบตามหลักเกณฑ์</p>
    <p class="mt-3">สำรองล่าสุด <strong data-test="backup-last" class="num">{{ formatThaiDateTime(backup.lastAt) }}</strong></p>
    <div class="flex flex-wrap gap-2 mt-4">
      <Button data-test="backup-now" label="สำรองตอนนี้" :loading="busy" @click="backupNow"><template #icon><IconDatabaseExport :size="18" aria-hidden="true" /></template></Button>
      <Button label="ดาวน์โหลด" severity="secondary" outlined @click="download"><template #icon><IconDownload :size="18" aria-hidden="true" /></template></Button>
      <Button data-test="restore" label="กู้คืน" severity="danger" outlined @click="askRestore"><template #icon><IconRestore :size="18" aria-hidden="true" /></template></Button>
    </div>
    <Dialog v-model:visible="restoreOpen" modal header="กู้คืนข้อมูล (ขั้นที่ 2 จาก 2)" :style="{ width: 'min(440px, 95vw)' }">
      <form class="flex flex-col gap-3" @submit.prevent="typed === 'กู้คืน' && restore()">
        <label for="restore-typed" class="text-sm">พิมพ์คำว่า <strong>กู้คืน</strong> เพื่อยืนยัน</label>
        <input id="restore-typed" v-model="typed" data-test="restore-typed" class="text-input" autocomplete="off" />
        <div class="flex justify-end gap-2">
          <Button type="button" label="ยกเลิก" text severity="secondary" @click="restoreOpen = false" />
          <Button type="submit" data-test="restore-confirm" label="กู้คืนข้อมูล" severity="danger" :disabled="typed !== 'กู้คืน'" />
        </div>
      </form>
    </Dialog>
  </section>
</template>

<style scoped>
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
</style>
