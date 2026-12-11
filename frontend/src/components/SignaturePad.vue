<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { IconEraser, IconUpload, IconPencil } from '@tabler/icons-vue'
import { shrinkImage } from '@/utils/images'

const props = defineProps({
  modelValue: { type: String, default: null },
  readonly: { type: Boolean, default: false },
  label: { type: String, default: 'ลายเซ็น' },
})
const emit = defineEmits(['update:modelValue'])

const canvas = ref(null)
const drawing = ref(false)
const redraw = ref(!props.modelValue)
const error = ref('')
let ctx = null
let dirty = false
const uid = Math.random().toString(36).slice(2, 8)

function setup() {
  const c = canvas.value
  if (!c) return
  try { ctx = c.getContext('2d') } catch { ctx = null }
  if (!ctx) return
  const ratio = window.devicePixelRatio || 1
  const rect = c.getBoundingClientRect()
  c.width = Math.max(1, rect.width) * ratio
  c.height = Math.max(1, rect.height) * ratio
  ctx.scale(ratio, ratio)
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#141414'
}
onMounted(setup)
watch(redraw, async (on) => { if (on) { await nextTick(); setup() } })

function point(e) {
  const r = canvas.value.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}
function down(e) {
  if (!ctx) return
  drawing.value = true
  canvas.value.setPointerCapture?.(e.pointerId)
  const p = point(e)
  ctx.beginPath()
  ctx.moveTo(p.x, p.y)
}
function move(e) {
  if (!drawing.value || !ctx) return
  const p = point(e)
  ctx.lineTo(p.x, p.y)
  ctx.stroke()
  dirty = true
}
function up() {
  if (!drawing.value) return
  drawing.value = false
  if (!dirty) return
  try { emit('update:modelValue', canvas.value.toDataURL('image/png')) } catch { error.value = 'บันทึกลายเซ็นไม่สำเร็จ ลองอัปโหลดรูปแทน' }
}
function clear() {
  dirty = false
  if (ctx && canvas.value) ctx.clearRect(0, 0, canvas.value.width, canvas.value.height)
  redraw.value = true
  emit('update:modelValue', null)
}
async function upload(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { error.value = 'รับเฉพาะรูป PNG, JPG, WEBP'; return }
  if (file.size > 2 * 1024 * 1024) { error.value = 'รูปลายเซ็นต้องไม่เกิน 2 MB'; return }
  error.value = ''
  const url = await shrinkImage(file, { maxWidth: 600, maxHeight: 200, type: 'image/png' })
  redraw.value = false
  emit('update:modelValue', url)
}
</script>

<template>
  <div data-test="signature-pad" class="flex flex-col gap-2">
    <p class="font-semibold text-sm">{{ label }}</p>
    <div v-if="modelValue && (!redraw || readonly)" class="sig-box">
      <img :src="modelValue" :alt="label" class="max-h-full max-w-full object-contain" />
    </div>
    <p v-else-if="readonly" class="text-sm text-2">ยังไม่มีลายเซ็น</p>
    <canvas v-else ref="canvas" class="sig-box sig-canvas" aria-label="พื้นที่เซ็นชื่อ" role="img" @pointerdown.prevent="down" @pointermove.prevent="move" @pointerup="up" @pointerleave="up" @pointercancel="up" />
    <div v-if="!readonly" class="flex flex-wrap gap-2">
      <button v-if="modelValue && !redraw" type="button" class="btn" @click="redraw = true"><IconPencil :size="18" aria-hidden="true" />วาดใหม่</button>
      <button type="button" data-test="signature-clear" class="btn" @click="clear"><IconEraser :size="18" aria-hidden="true" />ล้าง</button>
      <label class="btn" :for="`sig-${uid}`"><IconUpload :size="18" aria-hidden="true" />อัปโหลดรูปลายเซ็น</label>
      <input :id="`sig-${uid}`" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="upload" />
    </div>
    <p v-if="!readonly && (redraw || !modelValue)" class="text-xs text-2">ใช้นิ้วหรือเมาส์เซ็นในกรอบ</p>
    <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.sig-box { display: flex; align-items: center; justify-content: center; width: 100%; max-width: 420px; height: 160px; border: 1px dashed var(--line-strong); border-radius: var(--radius-control); background: #fff; }
.sig-canvas { touch-action: none; cursor: crosshair; }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; cursor: pointer; font-size: var(--fs-14); }
.btn:hover { border-color: var(--ink); }
.btn:has(+ input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
</style>
