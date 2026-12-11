<script setup>
import { computed, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import { IconCopy, IconRefresh, IconShieldLock } from '@tabler/icons-vue'
import { env } from '@/config/env'
import { formatThaiDate } from '@/utils/format'

const props = defineProps({
  share: { type: Object, required: true },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['update', 'regenerate'])
const toast = useToast()
const confirm = useConfirm()
const linkInput = ref(null)

const OPTIONS = [
  { v: 'private', l: 'ส่วนตัว', d: 'เฉพาะฉันเท่านั้น' },
  { v: 'evaluators', l: 'ผู้ประเมินที่เข้าสู่ระบบ', d: 'ผู้ประเมินของฉัน งานบุคลากร และแอดมิน' },
  { v: 'public', l: 'ทุกคนที่มีลิงก์', d: 'ไม่ต้องเข้าสู่ระบบ' },
]
const link = computed(() => {
  if (typeof window === 'undefined') return ''
  const { origin, pathname } = window.location
  return env.routerMode === 'hash' ? `${origin}${pathname}#/share/${props.share.token}` : `${origin}/share/${props.share.token}`
})

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    toast.add({ severity: 'success', summary: 'คัดลอกลิงก์แล้ว', life: 2500 })
  } catch {
    linkInput.value?.select()
    toast.add({ severity: 'info', summary: 'เลือกลิงก์ให้แล้ว', detail: 'กด Ctrl+C หรือแตะค้างเพื่อคัดลอก', life: 4000 })
  }
}

function regenerate() {
  confirm.require({
    header: 'สร้างลิงก์ใหม่',
    message: 'ลิงก์เดิมจะใช้ไม่ได้ทันที คนที่ได้ลิงก์เดิมไปต้องขอลิงก์ใหม่',
    acceptLabel: 'สร้างลิงก์ใหม่',
    rejectLabel: 'ยกเลิก',
    accept: () => emit('regenerate'),
  })
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <fieldset class="border-0 p-0 m-0">
      <legend class="font-semibold text-sm mb-2">ใครเปิดดูได้</legend>
      <div class="flex flex-col gap-2">
        <label v-for="o in OPTIONS" :key="o.v" class="opt" :class="{ on: share.visibility === o.v }">
          <input type="radio" name="visibility" :data-test="`visibility-${o.v}`" :value="o.v" :checked="share.visibility === o.v" :disabled="busy" @change="emit('update', { visibility: o.v })" />
          <span><span class="block font-medium">{{ o.l }}</span><span class="block text-xs text-2">{{ o.d }}</span></span>
        </label>
      </div>
    </fieldset>

    <label class="check">
      <input type="checkbox" role="switch" :checked="share.showEvidenceFiles" :disabled="busy" @change="emit('update', { showEvidenceFiles: $event.target.checked })" />
      แสดงไฟล์หลักฐาน (ปิดไว้จะแสดงเฉพาะจำนวนไฟล์)
    </label>

    <label class="flex flex-col gap-1 text-sm">
      <span class="font-semibold">วันหมดอายุของลิงก์ (ไม่บังคับ)</span>
      <span class="flex flex-wrap items-center gap-2">
        <input type="date" class="text-input" :value="share.expiresAt || ''" :disabled="busy" @change="emit('update', { expiresAt: $event.target.value || null })" />
        <span class="text-2">{{ share.expiresAt ? `ใช้ได้ถึง ${formatThaiDate(share.expiresAt)}` : 'ไม่หมดอายุ' }}</span>
      </span>
    </label>

    <div class="flex flex-col gap-1">
      <label for="share-link" class="font-semibold text-sm">ลิงก์</label>
      <div class="flex flex-col sm:flex-row gap-2">
        <input id="share-link" ref="linkInput" data-test="share-link" class="text-input flex-1 min-w-0" style="max-width: none" readonly :value="link" @focus="$event.target.select()" />
        <button type="button" class="btn" @click="copy"><IconCopy :size="18" aria-hidden="true" />คัดลอกลิงก์</button>
        <button type="button" data-test="regenerate" class="btn" :disabled="busy" @click="regenerate"><IconRefresh :size="18" aria-hidden="true" />สร้างลิงก์ใหม่</button>
      </div>
      <p v-if="share.visibility === 'private'" class="text-xs text-2">ตอนนี้ตั้งเป็นส่วนตัว คนอื่นเปิดลิงก์นี้ไม่ได้</p>
      <p v-if="env.apiMode === 'mock'" data-test="share-mock-note" class="text-xs p-2 rounded-md" style="background: var(--info-50); color: var(--info-700)">
        โหมดตัวอย่าง: ลิงก์ที่สร้างหรือเปลี่ยนในโหมดตัวอย่างเปิดได้เฉพาะในเบราว์เซอร์นี้ ถ้าจะส่งให้คนอื่นลองเปิด ใช้ลิงก์ตัวอย่าง #/share/demo-public
      </p>
    </div>

    <p class="flex items-center gap-2 text-sm p-3 rounded-md" style="background: var(--surface-2)">
      <IconShieldLock :size="18" class="shrink-0" aria-hidden="true" />หน้าสาธารณะไม่แสดงเลขบัตรประชาชนและเงินเดือน
    </p>
  </div>
</template>

<style scoped>
.opt { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--radius-control); cursor: pointer; }
.opt.on { border-color: var(--brand-600); background: var(--brand-50); }
.opt input, .check input { width: 20px; height: 20px; accent-color: var(--brand-600); flex-shrink: 0; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: var(--fs-14); cursor: pointer; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; max-width: 220px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; white-space: nowrap; }
.btn:hover:not(:disabled) { border-color: var(--ink); }
</style>
