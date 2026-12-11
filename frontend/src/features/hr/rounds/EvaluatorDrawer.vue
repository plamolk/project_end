<script setup>
import { ref, watch } from 'vue'
import Drawer from 'primevue/drawer'
import { useConfirm } from 'primevue/useconfirm'
import { IconTrash, IconPlus } from '@tabler/icons-vue'
import api from '@/api'
import { CAPACITY_LABELS } from '@/constants/labels'
import StatusBadge from '@/components/StatusBadge.vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  row: { type: Object, default: null },
})
const emit = defineEmits(['update:visible', 'changed'])
const confirm = useConfirm()

const candidates = ref([])
const pick = ref('')
const error = ref('')
const busy = ref(false)

async function loadCandidates() {
  if (!props.row) return
  try { candidates.value = await api.hr.listEvaluatorCandidates(props.row.evaluationId) } catch { candidates.value = [] }
  pick.value = ''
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
const add = () => pick.value && run(() => api.hr.addEvaluator(props.row.evaluationId, pick.value))
function remove(e) {
  confirm.require({
    header: 'ลบผู้ประเมิน',
    message: `ลบ ${e.name} ออกจากผู้ประเมินของ ${props.row.teacher.name}`,
    acceptLabel: 'ลบ',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => run(() => api.hr.removeEvaluator(e.assignmentId)),
  })
}
</script>

<template>
  <Drawer :visible="visible" position="right" header="จัดการผู้ประเมิน" :style="{ width: 'min(440px, 100vw)' }" @update:visible="emit('update:visible', $event)">
    <div v-if="row" data-test="evaluator-drawer" class="flex flex-col gap-4">
      <div>
        <p class="font-semibold">{{ row.teacher.name }}</p>
        <p class="text-sm text-2">{{ [row.departmentName && `แผนก${row.departmentName}`, row.standingLabel].filter(Boolean).join(' · ') }}</p>
      </div>
      <section>
        <h3 class="text-sm font-semibold mb-2">ผู้ประเมินในเคสนี้ ({{ row.evaluators.length }} คน)</h3>
        <ul class="m-0 p-0 list-none card">
          <li v-for="e in row.evaluators" :key="e.assignmentId" class="ev">
            <div class="flex-1 min-w-0">
              <p class="font-medium">{{ e.name }}</p>
              <p class="text-xs text-2">{{ CAPACITY_LABELS[e.capacity] }}</p>
            </div>
            <StatusBadge kind="assignment" :value="e.status" />
            <button type="button" class="icon-btn" :disabled="busy || e.status !== 'pending'" :aria-label="e.status !== 'pending' ? `ลบ ${e.name} ไม่ได้ เพราะเริ่มให้คะแนนแล้ว` : `ลบ ${e.name}`" data-test="remove-evaluator" @click="remove(e)"><IconTrash :size="18" aria-hidden="true" /></button>
          </li>
        </ul>
        <p class="text-xs text-2 mt-2">ผู้ประเมินที่เริ่มให้คะแนนแล้วลบไม่ได้</p>
      </section>
      <section class="flex flex-col gap-2">
        <label for="candidate" class="text-sm font-semibold">เพิ่มผู้ประเมิน (คนในหรือบุคคลภายนอกที่แอดมินเพิ่มไว้)</label>
        <div class="flex gap-2">
          <select id="candidate" v-model="pick" data-test="candidate-select" class="text-input flex-1 min-w-0">
            <option value="">เลือกผู้ประเมิน</option>
            <option v-for="c in candidates" :key="c.id" :value="c.id">{{ c.name }}{{ c.type === 'external' ? ` · ภายนอก (${c.org})` : '' }}</option>
          </select>
          <button type="button" data-test="add-evaluator" class="btn" :disabled="!pick || busy" @click="add"><IconPlus :size="18" aria-hidden="true" />เพิ่ม</button>
        </div>
        <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>
      </section>
    </div>
  </Drawer>
</template>

<style scoped>
.ev { display: flex; align-items: center; gap: 10px; padding: 8px 12px; }
.ev + .ev { border-top: 1px solid var(--line); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--radius-control); color: var(--text-2); }
.icon-btn:hover:not(:disabled) { background: var(--surface-2); color: var(--brand-700); }
.icon-btn:disabled { opacity: 0.35; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; }
.btn:disabled { opacity: 0.5; }
</style>
