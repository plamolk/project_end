<script setup>
import { computed, ref, watch } from 'vue'
import Drawer from 'primevue/drawer'
import Button from 'primevue/button'
import { useConfirm } from 'primevue/useconfirm'
import { IconInfoCircle, IconPlus, IconX } from '@tabler/icons-vue'
import { AREA_LABELS } from '@/constants/labels'

const props = defineProps({
  visible: { type: Boolean, default: false },
  indicator: { type: Object, default: null },
  error: { type: String, default: '' },
  pending: { type: Boolean, default: false },
})
const emit = defineEmits(['update:visible', 'save', 'delete'])
const confirm = useConfirm()
const form = ref(null)
const newSuggestion = ref('')
watch(() => [props.visible, props.indicator], () => {
  if (props.visible && props.indicator) form.value = { suggestions: [], description: '', scale: 4, evidenceRequired: false, area: 1, ...JSON.parse(JSON.stringify(props.indicator)) }
  newSuggestion.value = ''
}, { immediate: true })
const isNew = computed(() => !props.indicator?.id)
const PARTS = { workload: 'ภาระงาน', standard: 'ตัวชี้วัดตามมาตรฐาน', challenge: 'ประเด็นท้าทาย' }

function addSuggestion() {
  const s = newSuggestion.value.trim()
  if (!s) return
  form.value.suggestions = [...form.value.suggestions, s]
  newSuggestion.value = ''
}
function askDelete() {
  confirm.require({
    header: 'ลบตัวชี้วัด',
    message: `ลบข้อ ${form.value.code} ${form.value.title} ออกจากชุด`,
    acceptLabel: 'ลบ',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => emit('delete', form.value),
  })
}
</script>

<template>
  <Drawer :visible="visible" position="right" :header="isNew ? 'เพิ่มตัวชี้วัด' : 'แก้ไขตัวชี้วัด'" :style="{ width: 'min(480px, 100vw)' }" @update:visible="emit('update:visible', $event)">
    <form v-if="form" data-test="indicator-drawer" class="flex flex-col gap-4" @submit.prevent="emit('save', form)">
      <p class="flex items-start gap-2 text-sm p-3 rounded-md" style="background: var(--info-50); color: var(--info-700)">
        <IconInfoCircle :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />การแก้ไขมีผลกับ PA1 ที่เริ่มหลังจากนี้เท่านั้น PA1 ที่เริ่มแล้วใช้สำเนาชุด ณ วันเริ่ม
      </p>
      <div class="grid gap-3 grid-cols-2">
        <label class="field col-span-2"><span>ส่วน</span>
          <select v-model="form.part" class="text-input" :disabled="!isNew">
            <option v-for="(l, k) in PARTS" :key="k" :value="k">{{ l }}</option>
          </select>
        </label>
        <label v-if="form.part === 'standard'" class="field"><span>ด้าน</span>
          <select v-model.number="form.area" class="text-input">
            <option v-for="(l, k) in AREA_LABELS" :key="k" :value="Number(k)">{{ l }}</option>
          </select>
        </label>
        <label class="field"><span>ข้อ / ลำดับ</span><input v-model="form.code" type="text" class="text-input" :readonly="form.usedCount > 0" required /></label>
      </div>
      <label class="field"><span>ชื่อ</span><input v-model="form.title" data-test="ind-title" type="text" class="text-input" required /></label>
      <label v-if="form.part === 'standard'" class="field"><span>คำอธิบายตามมาตรฐาน</span><textarea v-model="form.description" rows="5" class="text-input py-2" /></label>
      <div v-if="form.part === 'standard'" class="field">
        <span>ตัวชี้วัดแนะนำ (ครูกดเพื่อเพิ่มต่อท้ายได้)</span>
        <ul class="m-0 p-0 list-none flex flex-col gap-1">
          <li v-for="(s, i) in form.suggestions" :key="i" class="sug">
            <span class="flex-1">{{ s }}</span>
            <button type="button" class="icon-btn" :aria-label="`ลบ ${s}`" @click="form.suggestions = form.suggestions.filter((_, k) => k !== i)"><IconX :size="16" aria-hidden="true" /></button>
          </li>
        </ul>
        <div class="flex gap-2">
          <input v-model="newSuggestion" type="text" class="text-input flex-1 min-w-0" placeholder="เช่น ผู้เรียนร้อยละ 70 ..." aria-label="ตัวชี้วัดแนะนำใหม่" @keydown.enter.prevent="addSuggestion" />
          <button type="button" class="btn" @click="addSuggestion"><IconPlus :size="16" aria-hidden="true" />เพิ่ม</button>
        </div>
      </div>
      <fieldset class="border-0 p-0 m-0">
        <legend class="font-semibold text-sm mb-1">สเกล</legend>
        <div class="flex gap-2">
          <label v-for="n in [4, 5]" :key="n" class="choice" :class="{ on: Number(form.scale) === n }"><input v-model.number="form.scale" type="radio" name="scale" class="sr-only" :value="n" />1–{{ n }}</label>
        </div>
      </fieldset>
      <label v-if="form.part === 'standard'" class="check"><input v-model="form.evidenceRequired" type="checkbox" />ต้องมีหลักฐานก่อนส่ง PA1</label>
      <p v-if="form.usedCount > 0" class="text-xs text-2">ใช้แล้วใน PA1 {{ form.usedCount }} คน · ลบหรือเปลี่ยนเลขข้อไม่ได้ แก้ชื่อและคำอธิบายได้</p>
      <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
      <div class="flex justify-between gap-2">
        <Button v-if="!isNew" type="button" data-test="ind-delete" label="ลบ" severity="danger" text @click="askDelete" />
        <span v-else />
        <Button type="submit" data-test="ind-save" label="บันทึก" :loading="pending" />
      </div>
    </form>
  </Drawer>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.text-input[readonly] { background: var(--surface-2); }
.sug { display: flex; align-items: center; gap: 6px; padding: 4px 4px 4px 10px; border: 1px solid var(--line); border-radius: var(--radius-control); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: var(--radius-control); color: var(--text-2); }
.btn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; }
.choice { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); cursor: pointer; }
.choice.on { border-color: var(--brand-600); background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: var(--fs-14); cursor: pointer; }
.check input { width: 20px; height: 20px; accent-color: var(--brand-600); }
</style>
