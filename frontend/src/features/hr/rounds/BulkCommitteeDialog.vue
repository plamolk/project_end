<script setup>
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { IconPlus, IconX } from '@tabler/icons-vue'
import api from '@/api'

// ตั้งกรรมการชุดเดียวให้ครูที่เลือก (README 3.3 · ออกแบบงานข้อ 3 หัวข้อ 5.5)
const props = defineProps({
  visible: { type: Boolean, default: false },
  evaluationIds: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:visible', 'applied'])

const candidates = ref([])
const form = ref({ chairId: '', secretaryId: '', memberIds: [''] })
const error = ref('')
const result = ref(null)
const busy = ref(false)

watch(() => props.visible, async (v) => {
  if (!v) return
  error.value = ''
  result.value = null
  try {
    const d = await api.hr.getCommitteeDefaults()
    candidates.value = d.candidates
    form.value = { chairId: d.directorId || '', secretaryId: '', memberIds: [''] }
  } catch (e) {
    error.value = e.message
  }
}, { immediate: true })

const optionText = (c) => `${c.name}${c.type === 'external' ? ` · บุคคลภายนอก (${c.org})` : ''}`
const addMember = () => form.value.memberIds.push('')
const removeMember = (i) => form.value.memberIds.splice(i, 1)

async function apply() {
  busy.value = true
  error.value = ''
  try {
    result.value = await api.hr.setCommittee(props.evaluationIds, { ...form.value, memberIds: form.value.memberIds.filter(Boolean) })
    emit('applied', result.value)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Dialog :visible="visible" modal header="ตั้งกรรมการให้ครูที่เลือก" :style="{ width: 'min(520px, 96vw)' }" @update:visible="emit('update:visible', $event)">
    <div data-test="bulk-dialog" class="flex flex-col gap-3">
      <template v-if="!result">
        <p class="text-sm text-2">ใช้กับครู {{ evaluationIds.length }} คน · แทนกรรมการเดิมทั้งชุด · ข้ามคนที่กรรมการเริ่มให้คะแนนแล้ว</p>
        <label class="field"><span>ประธาน</span>
          <select v-model="form.chairId" data-test="bulk-chair" class="text-input" @change="error = ''">
            <option value="">เลือกประธาน</option>
            <option v-for="c in candidates" :key="c.id" :value="c.id">{{ optionText(c) }}</option>
          </select>
        </label>
        <label class="field"><span>เลขานุการ</span>
          <select v-model="form.secretaryId" data-test="bulk-secretary" class="text-input" @change="error = ''">
            <option value="">เลือกเลขานุการ</option>
            <option v-for="c in candidates" :key="c.id" :value="c.id">{{ optionText(c) }}</option>
          </select>
        </label>
        <fieldset class="field border-0 p-0 m-0 min-w-0">
          <legend class="font-semibold text-sm mb-1">กรรมการ (อย่างน้อย 1 คน)</legend>
          <div v-for="(m, i) in form.memberIds" :key="i" class="flex gap-2 mb-2">
            <label class="sr-only" :for="`bulk-member-${i}`">กรรมการคนที่ {{ i + 1 }}</label>
            <select :id="`bulk-member-${i}`" v-model="form.memberIds[i]" data-test="bulk-member" class="text-input flex-1 min-w-0" @change="error = ''">
              <option value="">เลือกกรรมการ</option>
              <option v-for="c in candidates" :key="c.id" :value="c.id">{{ optionText(c) }}</option>
            </select>
            <button v-if="form.memberIds.length > 1" type="button" class="icon-btn" :aria-label="`ลบช่องกรรมการคนที่ ${i + 1}`" @click="removeMember(i)"><IconX :size="18" aria-hidden="true" /></button>
          </div>
          <button type="button" data-test="bulk-add-member" class="link-btn" @click="addMember"><IconPlus :size="16" aria-hidden="true" />เพิ่มกรรมการอีกคน</button>
        </fieldset>
        <p v-if="error" data-test="bulk-error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <Button type="button" label="ยกเลิก" text severity="secondary" @click="emit('update:visible', false)" />
          <Button type="button" data-test="bulk-apply" :label="`ใช้กับ ${evaluationIds.length} คน`" :loading="busy" @click="apply" />
        </div>
      </template>
      <template v-else>
        <p data-test="bulk-result" class="font-semibold" role="status">ตั้งแล้ว {{ result.applied.length }} คน · ข้าม {{ result.skipped.length }} คน</p>
        <ul v-if="result.skipped.length" class="m-0 pl-5 text-sm">
          <li v-for="x in result.skipped" :key="x.evaluationId">{{ x.teacherName }} — {{ x.reason }}</li>
        </ul>
        <div class="flex justify-end"><Button type="button" label="ปิด" @click="emit('update:visible', false)" /></div>
      </template>
    </div>
  </Dialog>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-control); color: var(--text-2); flex-shrink: 0; }
.link-btn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; color: var(--info-700); font-size: var(--fs-14); }
</style>
