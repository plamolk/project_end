<script setup>
import { computed, ref } from 'vue'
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
const source = ref('latest')
const file = ref(null)
const fileError = ref('')
const BACKUP_FILE = /\.(zip|sql|sql\.gz)$/i
const canRestore = computed(() => typed.value === 'กู้คืน' && (source.value === 'latest' || (file.value && !fileError.value)))
const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

function pickFile(e) {
  const f = e.target.files?.[0] || null
  e.target.value = ''
  file.value = f
  fileError.value = f && !BACKUP_FILE.test(f.name) ? 'ไฟล์สำรองต้องเป็น .zip, .sql หรือ .sql.gz' : ''
}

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
    accept: () => { typed.value = ''; source.value = 'latest'; file.value = null; fileError.value = ''; restoreOpen.value = true },
  })
}
async function restore() {
  if (!canRestore.value) return
  try {
    await api.admin.restoreBackup(source.value === 'file' ? { source: 'file', fileName: file.value.name, file: file.value } : { source: 'latest' })
  } catch (e) {
    fileError.value = e.message
    return
  }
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
      <form class="flex flex-col gap-3" @submit.prevent="restore">
        <fieldset class="border-0 p-0 m-0 flex flex-col gap-2">
          <legend class="text-sm font-semibold mb-1">กู้คืนจาก</legend>
          <label class="opt" :class="{ on: source === 'latest' }">
            <input v-model="source" type="radio" name="restore-source" value="latest" data-test="restore-source-latest" />
            <span>สำรองล่าสุด <span class="block text-xs text-2">{{ formatThaiDateTime(backup.lastAt) }}</span></span>
          </label>
          <label class="opt" :class="{ on: source === 'file' }">
            <input v-model="source" type="radio" name="restore-source" value="file" data-test="restore-source-file" />
            <span>ไฟล์สำรองในเครื่อง <span class="block text-xs text-2">ไฟล์ที่ดาวน์โหลดเก็บไว้ (.zip, .sql หรือ .sql.gz)</span></span>
          </label>
        </fieldset>
        <div v-if="source === 'file'" class="flex flex-col gap-1">
          <label for="restore-file" class="pick">เลือกไฟล์สำรอง</label>
          <input id="restore-file" data-test="restore-file" type="file" accept=".zip,.sql,.gz" class="sr-only" @change="pickFile" />
          <p v-if="file" class="text-sm">{{ file.name }} <span class="text-2">· {{ sizeText(file.size) }}</span></p>
          <p v-if="fileError" class="text-sm" style="color: var(--brand-700)" role="alert">{{ fileError }}</p>
        </div>
        <label for="restore-typed" class="text-sm">พิมพ์คำว่า <strong>กู้คืน</strong> เพื่อยืนยัน</label>
        <input id="restore-typed" v-model="typed" data-test="restore-typed" class="text-input" autocomplete="off" />
        <div class="flex justify-end gap-2">
          <Button type="button" label="ยกเลิก" text severity="secondary" @click="restoreOpen = false" />
          <Button type="submit" data-test="restore-confirm" label="กู้คืนข้อมูล" severity="danger" :disabled="!canRestore" />
        </div>
      </form>
    </Dialog>
  </section>
</template>

<style scoped>
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.opt { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--radius-control); cursor: pointer; font-size: var(--fs-14); }
.opt.on { border-color: var(--brand-600); background: var(--brand-50); }
.opt input { width: 20px; height: 20px; accent-color: var(--brand-600); flex-shrink: 0; }
.pick { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border: 1px dashed var(--line-strong); border-radius: var(--radius-control); cursor: pointer; width: fit-content; }
.pick:hover { border-color: var(--brand-600); }
</style>
