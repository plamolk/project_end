<script setup>
import { computed, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { IconFileSpreadsheet, IconAlertCircle } from '@tabler/icons-vue'
import api from '@/api'
import { ROLE_LABELS, STANDING_SHORT } from '@/constants/labels'

const props = defineProps({ visible: { type: Boolean, default: false } })
const emit = defineEmits(['update:visible', 'imported'])
const preview = ref(null)
const error = ref('')
const busy = ref(false)
watch(() => props.visible, (v) => { if (v) { preview.value = null; error.value = '' } })
const valid = computed(() => (preview.value?.rows || []).filter((r) => !r.error))

async function pick(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  error.value = ''
  try { preview.value = await api.admin.previewImport(file) } catch (err) { error.value = err.message }
}
async function confirmImport() {
  busy.value = true
  try {
    const res = await api.admin.confirmImport(preview.value.rows)
    emit('imported', res.added)
    emit('update:visible', false)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Dialog :visible="visible" modal header="นำเข้าผู้ใช้จาก Excel" :style="{ width: 'min(760px, 96vw)' }" @update:visible="emit('update:visible', $event)">
    <div class="flex flex-col gap-4">
      <p class="text-sm text-2">คอลัมน์ที่ต้องมี: ชื่อ-สกุล, อีเมล, แผนก, วิทยฐานะ, บทบาท · โหมดตัวอย่างไม่อ่านไฟล์จริง จะแสดงข้อมูลตัวอย่าง 5 แถว</p>
      <div>
        <label for="import-file" class="pick"><IconFileSpreadsheet :size="18" aria-hidden="true" />เลือกไฟล์ (.xlsx, .xls, .csv)</label>
        <input id="import-file" data-test="import-file" type="file" accept=".xlsx,.xls,.csv" class="sr-only" @change="pick" />
      </div>
      <div v-if="preview" data-test="import-preview" class="overflow-x-auto card">
        <table class="w-full text-sm" style="border-collapse: collapse; min-width: 600px">
          <caption class="sr-only">ตัวอย่างข้อมูลที่จะนำเข้าจาก {{ preview.fileName }}</caption>
          <thead><tr style="background: var(--surface-2)"><th scope="col" class="px-3 py-2 text-left">ชื่อ</th><th scope="col" class="px-3 py-2 text-left">อีเมล</th><th scope="col" class="px-3 py-2 text-left">แผนก</th><th scope="col" class="px-3 py-2 text-left">วิทยฐานะ</th><th scope="col" class="px-3 py-2 text-left">บทบาท</th><th scope="col" class="px-3 py-2 text-left">ตรวจ</th></tr></thead>
          <tbody>
            <tr v-for="r in preview.rows" :key="r.email + r.name" :style="r.error ? { background: 'var(--brand-50)' } : {}" style="border-top: 1px solid var(--line)">
              <td class="px-3 py-2">{{ r.name }}</td><td class="px-3 py-2">{{ r.email }}</td><td class="px-3 py-2">{{ r.department || '—' }}</td>
              <td class="px-3 py-2">{{ STANDING_SHORT[r.standing] || '—' }}</td><td class="px-3 py-2">{{ r.roles.map((x) => ROLE_LABELS[x]).join(', ') }}</td>
              <td class="px-3 py-2"><span v-if="r.error" class="inline-flex items-center gap-1" style="color: var(--brand-700)"><IconAlertCircle :size="16" aria-hidden="true" />{{ r.error }}</span><span v-else style="color: var(--success-700)">พร้อม</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
      <div class="flex justify-end gap-2">
        <Button label="ยกเลิก" text severity="secondary" @click="emit('update:visible', false)" />
        <Button data-test="import-confirm" :label="`นำเข้า ${valid.length} รายการ`" :disabled="!valid.length || busy" :loading="busy" @click="confirmImport" />
      </div>
    </div>
  </Dialog>
</template>

<style scoped>
.pick { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px dashed var(--line-strong); border-radius: var(--radius-control); cursor: pointer; }
.pick:hover { border-color: var(--brand-600); }
</style>
