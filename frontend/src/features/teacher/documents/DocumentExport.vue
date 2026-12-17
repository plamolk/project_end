<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IconDownload, IconInfoCircle } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { usePrint } from '@/composables/usePrint'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import PaDocument from './PaDocument.vue'
import SelfDocument from './SelfDocument.vue'

const props = defineProps({
  /** ชนิดเอกสารที่เลือกได้: 'pa' = PA1, 'self' = แบบประเมินตนเอง */
  types: { type: Array, default: () => ['pa', 'self'] },
  roundId: { type: String, default: undefined },
  fiscalYear: { type: Number, default: undefined },
})

const LABELS = { pa: 'PA1', self: 'แบบประเมินตนเอง' }
const SHEET_PX = 794 // 210mm ที่ 96dpi

const auth = useAuthStore()
const { printing, blocked, print } = usePrint()
const state = ref('loading')
const docs = ref(null)
const today = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const options = ref({ type: props.types[0], coverDate: today(), attachEvidence: true })

async function load() {
  state.value = 'loading'
  try {
    docs.value = await api.teacher.getDocuments(auth.user.id, { roundId: props.roundId, fiscalYear: props.fiscalYear })
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)
watch(() => [props.roundId, props.fiscalYear], load)

const selfAvailable = computed(() => !!docs.value?.self)
const canPrint = computed(() => state.value === 'ready' && (options.value.type !== 'self' || selfAvailable.value))
const docComponent = computed(() => (options.value.type === 'self' ? SelfDocument : PaDocument))
const docOptions = computed(() => ({ coverDate: options.value.coverDate, attachEvidence: options.value.attachEvidence }))

// ย่อหน้ากระดาษ A4 ให้พอดีความกว้างของกล่องภาพตัวอย่าง
const box = ref(null)
const inner = ref(null)
const scale = ref(1)
const innerHeight = ref(0)
let observer = null
function measure() {
  if (!box.value || !inner.value) return
  const width = box.value.clientWidth - 24
  scale.value = width > 0 ? Math.min(1, width / SHEET_PX) : 1
  innerHeight.value = inner.value.offsetHeight
}
watch(inner, (el) => {
  observer?.disconnect()
  if (!el) return
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure)
    observer.observe(box.value)
    observer.observe(el)
  }
  measure()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div class="grid gap-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]" data-test="document-export">
    <div class="flex flex-col gap-4">
      <fieldset v-if="types.length > 1" class="border-0 p-0 m-0">
        <legend class="font-semibold text-sm mb-2">เอกสาร</legend>
        <div class="flex flex-wrap gap-2">
          <label v-for="t in types" :key="t" class="choice" :class="{ on: options.type === t, off: t === 'self' && state === 'ready' && !selfAvailable }">
            <input v-model="options.type" type="radio" class="sr-only" name="doc-type" :value="t" :disabled="t === 'self' && state === 'ready' && !selfAvailable" />{{ LABELS[t] }}
          </label>
        </div>
      </fieldset>
      <p v-if="types.includes('self') && state === 'ready' && !selfAvailable" data-test="self-unavailable" class="hint">
        <IconInfoCircle :size="18" aria-hidden="true" class="shrink-0" />ส่ง PA1 ก่อน จึงจะออกแบบประเมินตนเองได้
      </p>
      <label class="flex flex-col gap-1 text-sm">
        <span class="font-semibold">{{ options.type === 'self' ? 'วันที่ลงนาม' : 'วันที่บนปก' }}</span>
        <input v-model="options.coverDate" type="date" class="text-input" />
      </label>
      <label class="check"><input v-model="options.attachEvidence" type="checkbox" />แนบรูปหลักฐาน</label>
      <button type="button" data-test="print-doc" class="primary-btn" :disabled="!canPrint" @click="print"><IconDownload :size="18" aria-hidden="true" />ดาวน์โหลด PDF</button>
      <p v-if="blocked" data-test="print-blocked" role="alert" class="hint warn">
        <IconInfoCircle :size="18" aria-hidden="true" class="shrink-0" />เบราว์เซอร์ไม่เปิดหน้าต่างพิมพ์จากหน้านี้ (เช่น หน้าตัวอย่างที่ฝังในกรอบ) ให้เปิดระบบในแท็บใหม่หรือบนเครื่อง แล้วกดอีกครั้ง
      </p>
      <p class="text-xs text-2">ในหน้าต่างพิมพ์ เลือกปลายทาง "บันทึกเป็น PDF" · ภาพตัวอย่างนี้ยังไม่ใช่แบบฟอร์มทางการ</p>
    </div>

    <div>
      <SkeletonBlock v-if="state === 'loading'" :lines="6" />
      <ErrorState v-else-if="state === 'error'" @retry="load" />
      <p v-else-if="options.type === 'self' && !selfAvailable" class="card p-5 text-sm text-2">ยังไม่มีแบบประเมินตนเองให้แสดง</p>
      <div v-else ref="box" class="doc-preview" role="region" :aria-label="`ภาพตัวอย่าง ${LABELS[options.type]}`" tabindex="0">
        <div :style="{ height: innerHeight ? `${innerHeight * scale}px` : 'auto' }">
          <div ref="inner" class="doc-scale" :style="{ transform: `scale(${scale})` }">
            <component :is="docComponent" :docs="docs" :options="docOptions" />
          </div>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="printing && canPrint" class="print-root">
        <component :is="docComponent" :docs="docs" :options="docOptions" />
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.choice { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); cursor: pointer; font-size: var(--fs-14); }
.choice.on { border-color: var(--brand-600); background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
.choice.off { opacity: 0.5; cursor: not-allowed; }
.choice:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: var(--fs-14); cursor: pointer; }
.check input { width: 20px; height: 20px; accent-color: var(--brand-600); }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; max-width: 220px; }
.hint.warn { background: var(--warning-50, #fff7ed); color: var(--warning-700, #9a3412); }
.hint { display: flex; gap: 8px; font-size: var(--fs-14); padding: 10px 12px; border-radius: var(--radius-control); background: var(--info-50); color: var(--info-700); }
.primary-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 18px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; font-weight: 500; }
.primary-btn:hover:not(:disabled) { background: var(--brand-700); }
.primary-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.doc-preview { max-height: 75vh; overflow: auto; padding: 12px; border-radius: var(--radius-control); background: var(--surface-2); border: 1px solid var(--line); }
.doc-scale { width: 794px; transform-origin: top left; }
.doc-scale :deep(.doc-sheet) { box-shadow: 0 1px 3px rgb(0 0 0 / 0.15); }
</style>
