<script setup>
import { computed, ref } from 'vue'
import Dialog from 'primevue/dialog'
import { useConfirm } from 'primevue/useconfirm'
import { IconUpload, IconCamera, IconLink, IconPhoto, IconFileTypePdf, IconArrowUp, IconArrowDown, IconTrash, IconMaximize, IconExternalLink } from '@tabler/icons-vue'
import { POLICY } from '@/config/policy'
import { validateFiles, toEvidence, linkEvidence, REJECT_MESSAGES } from '@/utils/files'
import { useBreakpoint } from '@/composables/useBreakpoint'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  readonly: { type: Boolean, default: false },
  limitTotal: { type: Number, default: null },
  allowLinks: { type: Boolean, default: true },
  label: { type: String, default: 'หลักฐาน' },
  accept: { type: String, default: 'image/jpeg,image/png,image/webp,application/pdf' },
})
const emit = defineEmits(['update:modelValue'])
const confirm = useConfirm()
const { isMobile } = useBreakpoint()

const messages = ref([])
const dragging = ref(false)
const dragIndex = ref(null)
const linkOpen = ref(false)
const linkUrl = ref('')
const linkError = ref('')
const preview = ref(null)
const uid = Math.random().toString(36).slice(2, 8)

const full = computed(() => props.limitTotal !== null && props.modelValue.length >= props.limitTotal)
const isImage = (e) => e.kind === 'file' && e.mime?.startsWith('image/')

function addFiles(list) {
  const files = Array.from(list || [])
  if (!files.length) return
  const { accepted, rejected } = validateFiles(files, {
    types: POLICY.evidenceTypes, maxBytes: POLICY.maxEvidenceBytes, maxCount: POLICY.maxEvidencePerUpload,
    existingCount: props.modelValue.length, limitTotal: props.limitTotal,
  })
  messages.value = rejected.map((r) => `${r.name}: ${r.reason === 'count' && props.limitTotal !== null && accepted.length + props.modelValue.length >= props.limitTotal ? `แนบได้สูงสุด ${props.limitTotal} ไฟล์` : REJECT_MESSAGES[r.reason]}`)
  if (accepted.length) emit('update:modelValue', [...props.modelValue, ...accepted.map(toEvidence)])
}

function onInput(e) {
  addFiles(e.target.files)
  e.target.value = ''
}

function onDrop(e) {
  dragging.value = false
  if (props.readonly) return
  addFiles(e.dataTransfer?.files)
}

function move(i, step) {
  const j = i + step
  if (j < 0 || j >= props.modelValue.length) return
  const next = [...props.modelValue]
  ;[next[i], next[j]] = [next[j], next[i]]
  emit('update:modelValue', next)
}

function setCaption(i, caption) {
  const next = props.modelValue.map((e, k) => (k === i ? { ...e, caption } : e))
  emit('update:modelValue', next)
}

function remove(i) {
  confirm.require({
    header: 'ลบหลักฐาน',
    message: `ลบ "${props.modelValue[i].name}" ออกจากรายการนี้`,
    acceptLabel: 'ลบ',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => emit('update:modelValue', props.modelValue.filter((_, k) => k !== i)),
  })
}

function addLink() {
  const url = linkUrl.value.trim()
  if (!/^https?:\/\/\S+\.\S+/.test(url)) {
    linkError.value = 'ใส่ลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://'
    return
  }
  emit('update:modelValue', [...props.modelValue, linkEvidence(url)])
  linkUrl.value = ''
  linkError.value = ''
  linkOpen.value = false
}

function onDragStart(i) { dragIndex.value = i }
function onDropOn(i) {
  if (dragIndex.value === null || dragIndex.value === i) return
  const next = [...props.modelValue]
  const [item] = next.splice(dragIndex.value, 1)
  next.splice(i, 0, item)
  dragIndex.value = null
  emit('update:modelValue', next)
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <p class="font-semibold text-sm">{{ label }}<span v-if="!readonly" class="font-normal text-2"> (ลากเพื่อเรียงลำดับ)</span></p>

    <ul v-if="modelValue.length" class="m-0 p-0 list-none grid gap-3" style="grid-template-columns: repeat(auto-fill, minmax(150px, 1fr))">
      <li v-for="(e, i) in modelValue" :key="e.id" class="card overflow-hidden flex flex-col" :draggable="!readonly && !isMobile" @dragstart="onDragStart(i)" @dragover.prevent @drop.prevent="onDropOn(i)">
        <button type="button" class="thumb" :aria-label="`ดู ${e.name}`" @click="preview = e">
          <img v-if="isImage(e) && e.url" :src="e.url" :alt="e.caption || e.name" class="w-full h-full object-cover" />
          <span v-else class="flex flex-col items-center justify-center gap-1 h-full text-2">
            <IconLink v-if="e.kind === 'link'" :size="28" aria-hidden="true" />
            <IconFileTypePdf v-else-if="e.mime === 'application/pdf'" :size="28" aria-hidden="true" />
            <IconPhoto v-else :size="28" aria-hidden="true" />
          </span>
        </button>
        <div class="p-2 flex flex-col gap-1">
          <span class="text-xs font-medium truncate" :title="e.name">{{ e.name }}</span>
          <input v-if="!readonly" data-test="caption" class="caption" type="text" :value="e.caption" :aria-label="`คำอธิบายใต้รูป ${e.name}`" placeholder="คำอธิบายใต้รูป" @input="setCaption(i, $event.target.value)" />
          <span v-else-if="e.caption" class="text-xs text-2">{{ e.caption }}</span>
          <div v-if="!readonly" class="flex gap-1">
            <button type="button" class="icon-btn" :aria-label="`เลื่อนขึ้น ${e.name}`" :disabled="i === 0" @click="move(i, -1)"><IconArrowUp :size="16" aria-hidden="true" /></button>
            <button type="button" data-test="move-down" class="icon-btn" :aria-label="`เลื่อนลง ${e.name}`" :disabled="i === modelValue.length - 1" @click="move(i, 1)"><IconArrowDown :size="16" aria-hidden="true" /></button>
            <span class="flex-1" />
            <button type="button" class="icon-btn" :aria-label="`ลบ ${e.name}`" @click="remove(i)"><IconTrash :size="16" aria-hidden="true" /></button>
          </div>
        </div>
      </li>
    </ul>
    <p v-else-if="readonly" class="text-sm text-2">ยังไม่มีหลักฐาน</p>

    <template v-if="!readonly">
      <div v-if="!full" class="drop rounded-md p-4 flex flex-col sm:flex-row sm:items-center gap-3" :class="{ dragging }" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop">
        <div class="flex flex-wrap gap-2">
          <label class="btn" :for="`file-${uid}`"><IconUpload :size="18" aria-hidden="true" />เลือกไฟล์</label>
          <input :id="`file-${uid}`" data-test="file-input" type="file" multiple class="sr-only" :accept="accept" @change="onInput" />
          <template v-if="isMobile">
            <label class="btn" :for="`cam-${uid}`"><IconCamera :size="18" aria-hidden="true" />ถ่ายรูป</label>
            <input :id="`cam-${uid}`" type="file" accept="image/*" capture="environment" class="sr-only" @change="onInput" />
          </template>
          <button v-if="allowLinks" type="button" data-test="add-link-toggle" class="btn" :aria-expanded="linkOpen" @click="linkOpen = !linkOpen"><IconLink :size="18" aria-hidden="true" />เพิ่มลิงก์</button>
        </div>
        <p class="text-xs text-2">ลากไฟล์มาวางได้ · JPG, PNG, WEBP, PDF ไฟล์ละไม่เกิน 50 MB ครั้งละไม่เกิน 20 ไฟล์<template v-if="limitTotal"> · สูงสุด {{ limitTotal }} ไฟล์</template></p>
      </div>
      <p v-else class="text-xs text-2">แนบครบ {{ limitTotal }} ไฟล์แล้ว ลบไฟล์เดิมก่อนถ้าต้องการเปลี่ยน</p>
      <div v-if="linkOpen" class="flex flex-col sm:flex-row gap-2">
        <label :for="`link-${uid}`" class="sr-only">ลิงก์หลักฐาน</label>
        <input :id="`link-${uid}`" v-model="linkUrl" data-test="link-url" type="url" class="caption flex-1" style="min-height: 44px" placeholder="https://" @keydown.enter.prevent="addLink" />
        <button type="button" data-test="add-link" class="btn" @click="addLink">เพิ่ม</button>
      </div>
      <p v-if="linkError" class="text-sm" style="color: var(--brand-700)">{{ linkError }}</p>
      <ul v-if="messages.length" class="m-0 pl-5 text-sm" style="color: var(--brand-700)" aria-live="polite">
        <li v-for="m in messages" :key="m">{{ m }}</li>
      </ul>
      <p class="text-xs text-3">โหมดตัวอย่าง: ไฟล์ที่แนบเองจะแสดงได้จนกว่าจะรีเฟรชหน้า</p>
    </template>

    <Dialog :visible="Boolean(preview)" modal :header="preview?.name" :style="{ width: 'min(900px, 95vw)' }" @update:visible="(v) => { if (!v) preview = null }">
      <template v-if="preview">
        <img v-if="isImage(preview) && preview.url" :src="preview.url" :alt="preview.caption || preview.name" class="w-full" />
        <a v-else-if="preview.kind === 'link'" :href="preview.url" target="_blank" rel="noopener" class="inline-flex items-center gap-1">{{ preview.url }}<IconExternalLink :size="16" aria-hidden="true" /></a>
        <div v-else class="flex flex-col items-center gap-2 py-10 text-2"><IconMaximize :size="32" aria-hidden="true" /><span>ตัวอย่างไฟล์จะแสดงเมื่อเชื่อมต่อระบบจริง</span></div>
        <p v-if="preview.caption" class="text-sm text-2 mt-2">{{ preview.caption }}</p>
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.thumb { display: block; aspect-ratio: 4 / 3; width: 100%; background: var(--surface-2); border: 0; padding: 0; cursor: zoom-in; }
.caption { width: 100%; font: inherit; font-size: var(--fs-14); border: 1px solid var(--line); border-radius: var(--radius-control); padding: 4px 8px; min-height: 44px; }
@media (max-width: 767px) { .caption { font-size: 16px; } }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-control); color: var(--text-2); }
.icon-btn:hover:not(:disabled) { background: var(--surface-2); color: var(--ink); }
.icon-btn:disabled { opacity: 0.35; }
.drop { border: 1px dashed var(--line-strong); background: var(--surface); }
.drop.dragging { border-color: var(--brand-600); background: var(--brand-50); }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; cursor: pointer; font-size: var(--fs-14); }
.btn:hover { border-color: var(--ink); }
.btn:has(+ input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
</style>
