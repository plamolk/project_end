<script setup>
import { computed, ref, watch } from 'vue'
import Drawer from 'primevue/drawer'
import { useConfirm } from 'primevue/useconfirm'
import { IconTrash, IconPlus, IconArrowsExchange } from '@tabler/icons-vue'
import api from '@/api'
import { COMMITTEE_ROLE_LABELS } from '@/constants/labels'
import StatusBadge from '@/components/StatusBadge.vue'

// กรรมการของครู 1 คน: ประธาน 1 · เลขานุการ 1 · กรรมการอย่างน้อย 1 (README 3.3)
const props = defineProps({
  visible: { type: Boolean, default: false },
  row: { type: Object, default: null },
})
const emit = defineEmits(['update:visible', 'changed'])
const confirm = useConfirm()

const candidates = ref([])
const picks = ref({ chair: '', secretary: '', member: '' })
const replacing = ref({ id: '', pick: '' })
const error = ref('')
const busy = ref(false)

const byRole = (role) => (props.row?.evaluators || []).filter((e) => e.role === role)
const SLOTS = [
  { role: 'chair', hint: 'ต้องมี 1 คน' },
  { role: 'secretary', hint: 'ต้องมี 1 คน' },
  { role: 'member', hint: 'อย่างน้อย 1 คน' },
]
const optionText = (c) => `${c.name}${c.type === 'external' ? ` · บุคคลภายนอก (${c.org})` : ''}`

async function loadCandidates() {
  if (!props.row) return
  try { candidates.value = await api.hr.listEvaluatorCandidates(props.row.evaluationId) } catch { candidates.value = [] }
  picks.value = { chair: '', secretary: '', member: '' }
  replacing.value = { id: '', pick: '' }
}
watch(() => [props.visible, props.row?.evaluationId], ([v]) => { if (v) { error.value = ''; loadCandidates() } }, { immediate: true })

async function run(fn) {
  busy.value = true
  error.value = ''
  try {
    await fn()
    emit('changed')
    await loadCandidates()
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
const assign = (role) => picks.value[role] && run(() => api.hr.addEvaluator(props.row.evaluationId, picks.value[role], role))
const startReplace = (e) => { replacing.value = { id: e.assignmentId, pick: '' }; error.value = '' }
const doReplace = () => replacing.value.pick && run(() => api.hr.replaceEvaluator(replacing.value.id, replacing.value.pick))
function remove(e) {
  confirm.require({
    header: 'ลบกรรมการ',
    message: `ลบ ${e.name} (${COMMITTEE_ROLE_LABELS[e.role]}) ออกจากกรรมการของ ${props.row.teacher.name}`,
    acceptLabel: 'ลบ',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => run(() => api.hr.removeEvaluator(e.assignmentId)),
  })
}
const complete = computed(() => Boolean(props.row?.committeeComplete))
</script>

<template>
  <Drawer :visible="visible" position="right" header="จัดการกรรมการ" :style="{ width: 'min(460px, 100vw)' }" @update:visible="emit('update:visible', $event)">
    <div v-if="row" data-test="committee-drawer" class="flex flex-col gap-4">
      <div>
        <p class="font-semibold">{{ row.teacher.name }}</p>
        <p class="text-sm text-2">{{ [row.departmentName && `แผนก${row.departmentName}`, row.standingLabel].filter(Boolean).join(' · ') }}</p>
        <p data-test="committee-status" class="status mt-2" :class="complete ? 'ok' : 'bad'" role="status">{{ complete ? 'ครบ 3 บทบาทแล้ว' : 'กรรมการยังไม่ครบ · กรรมการยังเริ่มให้คะแนนไม่ได้' }}</p>
      </div>

      <section v-for="slot in SLOTS" :key="slot.role" :data-test="`role-${slot.role}`" class="flex flex-col gap-2">
        <h3 class="text-sm font-semibold">{{ COMMITTEE_ROLE_LABELS[slot.role] }} <span class="font-normal text-2">({{ slot.hint }})</span></h3>
        <ul v-if="byRole(slot.role).length" class="m-0 p-0 list-none card">
          <li v-for="e in byRole(slot.role)" :key="e.assignmentId" data-test="committee-row" class="ev">
            <div class="flex-1 min-w-0">
              <p class="font-medium">{{ e.name }}</p>
              <p v-if="e.external" class="text-xs text-2">บุคคลภายนอก</p>
              <div v-if="replacing.id === e.assignmentId" class="flex gap-2 mt-2">
                <label class="sr-only" :for="`replace-${e.assignmentId}`">เปลี่ยน{{ COMMITTEE_ROLE_LABELS[e.role] }}เป็น</label>
                <select :id="`replace-${e.assignmentId}`" v-model="replacing.pick" data-test="replace-select" class="text-input flex-1 min-w-0">
                  <option value="">เลือกคนใหม่</option>
                  <option v-for="c in candidates" :key="c.id" :value="c.id">{{ optionText(c) }}</option>
                </select>
                <button type="button" data-test="replace-confirm" class="btn" :disabled="!replacing.pick || busy" @click="doReplace">เปลี่ยน</button>
              </div>
            </div>
            <StatusBadge kind="assignment" :value="e.status" />
            <button v-if="slot.role !== 'member'" type="button" class="icon-btn" data-test="replace-evaluator" :disabled="busy || e.status !== 'pending'" :aria-label="e.status !== 'pending' ? `เปลี่ยน ${e.name} ไม่ได้ เพราะเริ่มให้คะแนนแล้ว` : `เปลี่ยน${COMMITTEE_ROLE_LABELS[e.role]} ${e.name}`" @click="startReplace(e)"><IconArrowsExchange :size="18" aria-hidden="true" /></button>
            <button type="button" class="icon-btn" data-test="remove-evaluator" :disabled="busy || e.status !== 'pending'" :aria-label="e.status !== 'pending' ? `ลบ ${e.name} ไม่ได้ เพราะเริ่มให้คะแนนแล้ว` : `ลบ ${e.name}`" @click="remove(e)"><IconTrash :size="18" aria-hidden="true" /></button>
          </li>
        </ul>
        <div v-if="slot.role === 'member' || !byRole(slot.role).length" class="flex gap-2">
          <label class="sr-only" :for="`pick-${slot.role}`">เลือก{{ COMMITTEE_ROLE_LABELS[slot.role] }}</label>
          <select :id="`pick-${slot.role}`" v-model="picks[slot.role]" :data-test="slot.role === 'member' ? 'candidate-select' : `assign-select-${slot.role}`" class="text-input flex-1 min-w-0">
            <option value="">{{ slot.role === 'member' ? 'เลือกกรรมการเพิ่ม' : `เลือก${COMMITTEE_ROLE_LABELS[slot.role]}` }}</option>
            <option v-for="c in candidates" :key="c.id" :value="c.id">{{ optionText(c) }}</option>
          </select>
          <button type="button" :data-test="slot.role === 'member' ? 'add-evaluator' : `assign-${slot.role}`" class="btn" :disabled="!picks[slot.role] || busy" @click="assign(slot.role)"><IconPlus :size="18" aria-hidden="true" />{{ slot.role === 'member' ? 'เพิ่ม' : 'ตั้ง' }}</button>
        </div>
      </section>

      <p class="text-xs text-2">เปลี่ยนหรือลบได้เฉพาะคนที่ยังไม่เริ่มให้คะแนน · คนในวิทยาลัยต้องมีบทบาทผู้ประเมิน (แอดมินเพิ่ม) หรือเป็นบุคคลภายนอก</p>
      <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
    </div>
  </Drawer>
</template>

<style scoped>
.ev { display: flex; align-items: center; gap: 8px; padding: 8px 12px; }
.ev + .ev { border-top: 1px solid var(--line); }
.status { display: inline-block; font-size: var(--fs-12); padding: 3px 10px; border-radius: 999px; }
.status.ok { background: var(--success-50); color: var(--success-700); }
.status.bad { background: var(--brand-50); color: var(--brand-700); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-control); color: var(--text-2); flex-shrink: 0; }
.icon-btn:hover:not(:disabled) { background: var(--surface-2); color: var(--brand-700); }
.icon-btn:disabled { opacity: 0.35; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; white-space: nowrap; }
.btn:disabled { opacity: 0.5; }
</style>
