<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { IconPlus, IconBell, IconUsers, IconCalendarEvent } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { formatThaiDate } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import KpiCard from '@/components/KpiCard.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import OpenRoundDialog from './rounds/OpenRoundDialog.vue'
import CommitteeDrawer from './rounds/CommitteeDrawer.vue'
import BulkCommitteeDialog from './rounds/BulkCommitteeDialog.vue'
import { COMMITTEE_ROLE_LABELS } from '@/constants/labels'

const auth = useAuthStore()
const route = useRoute()
const toast = useToast()
const confirm = useConfirm()
const readonly = computed(() => auth.isReadOnly(route))

const state = ref('loading')
const data = ref(null)
const dept = ref('')
const status = ref('all')
const openDialog = ref(false)
const openError = ref('')
const openPending = ref(false)
const extendOpen = ref(false)
const extendForm = ref({ teacherDeadline: '', evaluatorDeadline: '' })
const extendError = ref('')
const drawerRow = ref(null)
const drawerOpen = ref(false)
const selected = ref(new Set())
const bulkOpen = ref(false)

async function load(quiet = false) {
  if (!quiet) state.value = 'loading'
  try {
    data.value = await api.hr.getRoundsOverview()
    state.value = 'ready'
    if (drawerRow.value) drawerRow.value = data.value.rows.find((r) => r.evaluationId === drawerRow.value.evaluationId) || null
  } catch {
    state.value = 'error'
  }
}
onMounted(load)

const departments = computed(() => {
  const map = new Map((data.value?.rows || []).filter((r) => r.departmentId).map((r) => [r.departmentId, r.departmentName]))
  return [...map].sort((a, b) => a[1].localeCompare(b[1], 'th'))
})
const STATUS_FILTERS = [
  { v: 'all', l: 'ทุกสถานะ' },
  { v: 'pa', l: 'PA1 ยังไม่ส่ง' },
  { v: 'self', l: 'ยังไม่ส่งแบบเลื่อนขั้น' },
  { v: 'committee', l: 'กรรมการยังไม่ครบ' },
  { v: 'evaluating', l: 'รอผู้ประเมิน' },
  { v: 'done', l: 'ยืนยันครบแล้ว' },
]
const matches = (r) => ({
  all: true,
  committee: !r.committeeComplete,
  pa: r.paStatus !== 'submitted',
  self: r.paStatus === 'submitted' && r.evaluationStatus === 'draft',
  evaluating: ['submitted', 'locked'].includes(r.evaluationStatus),
  done: r.evaluationStatus === 'completed',
}[status.value])
const rows = computed(() => (data.value?.rows || []).filter((r) => (!dept.value || r.departmentId === dept.value) && matches(r)).map((r) => ({ ...r, id: r.evaluationId })))

const suggest = computed(() => {
  const latest = data.value?.rounds[0]
  if (!latest) return { fiscalYear: 2570, number: 1 }
  return latest.number === 1 ? { fiscalYear: latest.fiscalYear, number: 2 } : { fiscalYear: latest.fiscalYear + 1, number: 1 }
})

async function submitOpen(form) {
  openPending.value = true
  openError.value = ''
  try {
    const round = await api.hr.openRound(form)
    openDialog.value = false
    toast.add({ severity: 'success', summary: 'เปิดรอบแล้ว', detail: `ปีงบประมาณ ${round.fiscalYear} รอบ ${round.number}`, life: 3000 })
    await load()
  } catch (e) {
    openError.value = e.message
  } finally {
    openPending.value = false
  }
}

function askClose() {
  confirm.require({
    header: 'ปิดรอบประเมิน',
    message: 'หลังปิดรอบ ครูและผู้ประเมินจะแก้ไขไม่ได้ และผลจะถูกเก็บไว้ตามหลักเกณฑ์',
    acceptLabel: 'ปิดรอบ',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try { await api.hr.closeRound(data.value.openRound.id); toast.add({ severity: 'success', summary: 'ปิดรอบแล้ว', life: 2500 }); await load() } catch (e) { toast.add({ severity: 'error', summary: 'ปิดรอบไม่สำเร็จ', detail: e.message, life: 5000 }) }
    },
  })
}

function startExtend() {
  extendForm.value = { teacherDeadline: data.value.openRound.teacherDeadline, evaluatorDeadline: data.value.openRound.evaluatorDeadline }
  extendError.value = ''
  extendOpen.value = true
}
async function submitExtend() {
  try {
    await api.hr.extendRound(data.value.openRound.id, extendForm.value)
    extendOpen.value = false
    toast.add({ severity: 'success', summary: 'ขยายเวลาแล้ว', life: 2500 })
    await load(true)
  } catch (e) {
    extendError.value = e.message
  }
}

async function remind(row) {
  try {
    await api.hr.remind([row.teacher.id])
    toast.add({ severity: 'success', summary: 'ส่งการแจ้งเตือนแล้ว', detail: row.teacher.name, life: 2500 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'แจ้งเตือนไม่สำเร็จ', detail: e.message, life: 5000 })
  }
}
const toggle = (id, on) => { const next = new Set(selected.value); if (on) next.add(id); else next.delete(id); selected.value = next }
const selectAllShown = () => { selected.value = new Set([...selected.value, ...rows.value.map((r) => r.evaluationId)]) }
const clearSelection = () => { selected.value = new Set() }
const selectedIds = computed(() => [...selected.value])
function onBulkApplied() { clearSelection(); load(true) }
function manage(row) {
  drawerRow.value = row
  drawerOpen.value = true
}

const confirmedOf = (r) => r.evaluators.filter((e) => e.status === 'confirmed').length
const columns = computed(() => [
  { key: 'teacher', label: 'ครู', primary: true },
  { key: 'pa', label: 'PA1' },
  { key: 'self', label: 'ประเมินตนเอง' },
  { key: 'evaluators', label: 'กรรมการ' },
  ...(readonly.value ? [] : [{ key: 'actions', label: 'ดำเนินการ' }]),
])
</script>

<template>
  <div>
    <PageHeader title="รอบประเมินและติดตามสถานะ">
      <template v-if="!readonly && state === 'ready'" #actions>
        <Button data-test="open-round" label="เปิดรอบใหม่" @click="openError = ''; openDialog = true"><template #icon><IconPlus :size="18" aria-hidden="true" /></template></Button>
      </template>
    </PageHeader>
    <ReadOnlyBanner v-if="readonly" message="แอดมินดูได้อย่างเดียว · งานบุคลากรเป็นผู้แก้" />

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <template v-else>
      <EmptyState v-if="!data.openRound" title="ยังไม่มีรอบที่เปิดอยู่" :body="readonly ? '' : 'กดเปิดรอบใหม่เพื่อเริ่มการประเมิน'" />
      <template v-else>
        <section class="card p-5 mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p class="flex items-center gap-2 text-xl font-semibold">ปีงบประมาณ {{ data.openRound.label }} <StatusBadge kind="round" :value="data.openRound.status" /></p>
            <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-2 mt-1">
              <span class="inline-flex items-center gap-1"><IconCalendarEvent :size="16" aria-hidden="true" />ครูปิดรับ {{ formatThaiDate(data.openRound.teacherDeadline) }} ({{ data.daysLeft < 0 ? 'เลยกำหนดแล้ว' : `เหลือ ${data.daysLeft} วัน` }})</span>
              <span>ผู้ประเมินปิด {{ formatThaiDate(data.openRound.evaluatorDeadline) }}</span>
            </p>
          </div>
          <div v-if="!readonly" class="flex gap-2">
            <Button label="ขยายเวลา" severity="secondary" outlined @click="startExtend" />
            <Button label="ปิดรอบ" severity="secondary" outlined @click="askClose" />
          </div>
        </section>

        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-5">
          <KpiCard data-test="count-teachers" label="ครูในรอบ" :value="data.counts.teachers" suffix="คน" />
          <KpiCard label="ส่ง PA1 แล้ว" :value="data.counts.paComplete" :suffix="`/ ${data.counts.teachers}`" :aos-delay="40" />
          <KpiCard label="ส่งแบบเลื่อนขั้น" :value="data.counts.salarySubmitted" :suffix="`/ ${data.counts.teachers}`" :aos-delay="80" />
          <KpiCard label="ผู้ประเมินเริ่มครบ" :value="data.counts.evaluatorsComplete" :suffix="`/ ${data.counts.teachers}`" hint="ผู้ประเมินทุกคนเริ่มให้คะแนนแล้ว" :aos-delay="120" />
          <KpiCard label="ยืนยันครบ" :value="data.counts.confirmedAll" :suffix="`/ ${data.counts.teachers}`" :aos-delay="160" />
        </div>

        <div class="flex flex-wrap gap-3 mb-3">
          <label class="filter"><span>แผนก</span>
            <select v-model="dept" data-test="dept-filter" class="text-input">
              <option value="">ทุกแผนก</option>
              <option v-for="[id, name] in departments" :key="id" :value="id">{{ name }}</option>
            </select>
          </label>
          <label class="filter"><span>สถานะ</span>
            <select v-model="status" data-test="status-filter" class="text-input">
              <option v-for="f in STATUS_FILTERS" :key="f.v" :value="f.v">{{ f.l }}</option>
            </select>
          </label>
          <p class="self-end text-sm text-2 pb-3">แสดง {{ rows.length }} จาก {{ data.rows.length }} คน</p>
        </div>
        <div v-if="!readonly" class="flex flex-wrap items-center gap-2 mb-3">
          <button type="button" data-test="select-all" class="sbtn" :disabled="!rows.length" @click="selectAllShown">เลือกทั้งหมดที่แสดง</button>
          <button v-if="selected.size" type="button" class="sbtn" @click="clearSelection">ล้างที่เลือก</button>
          <Button data-test="bulk-committee" :label="`ตั้งกรรมการให้ที่เลือก (${selected.size})`" :disabled="!selected.size" @click="bulkOpen = true"><template #icon><IconUsers :size="18" aria-hidden="true" /></template></Button>
        </div>

        <div data-test="tracking">
          <ResponsiveTable :columns="columns" :rows="rows" caption="ตารางติดตามสถานะรายคน" empty-text="ไม่มีครูตามตัวกรองนี้">
            <template #cell-teacher="{ row }">
              <label v-if="!readonly" class="pick"><input type="checkbox" data-test="select-row" :checked="selected.has(row.evaluationId)" :aria-label="`เลือก ${row.teacher.name}`" @change="toggle(row.evaluationId, $event.target.checked)" /></label>
              <RouterLink data-test="case-link" :to="`/hr/cases/${row.evaluationId}`" class="case-link">{{ row.teacher.name }}</RouterLink>
              <span class="block text-xs text-2">{{ [row.departmentName && `แผนก${row.departmentName}`, row.standingLabel].filter(Boolean).join(' · ') }}</span>
            </template>
            <template #cell-pa="{ row }">
              <span class="inline-flex items-center gap-2"><StatusBadge kind="pa" :value="row.paStatus" /><span class="num text-xs text-2">{{ row.paProgress.done }} / {{ row.paProgress.total }}</span></span>
            </template>
            <template #cell-self="{ row }">
              <span class="inline-flex items-center gap-2"><StatusBadge kind="salary" :value="row.evaluationStatus" /><span class="num text-xs text-2">{{ row.selfProgress.done }} / {{ row.selfProgress.total }}</span></span>
            </template>
            <template #cell-evaluators="{ row }">
              <span class="block num">ยืนยัน {{ confirmedOf(row) }} / {{ row.evaluators.length }}</span>
              <span v-if="!row.committeeComplete" data-test="committee-incomplete" class="badge-bad">กรรมการยังไม่ครบ</span>
              <span class="block text-xs text-2">{{ row.evaluators.map((e) => `${COMMITTEE_ROLE_LABELS[e.role]}: ${e.name}`).join(' · ') }}</span>
            </template>
            <template #cell-actions="{ row }">
              <span class="flex flex-wrap gap-2">
                <button type="button" class="sbtn" :aria-label="`แจ้งเตือน ${row.teacher.name}`" @click="remind(row)"><IconBell :size="16" aria-hidden="true" />แจ้งเตือน</button>
                <button type="button" data-test="manage-evaluators" class="sbtn" @click="manage(row)"><IconUsers :size="16" aria-hidden="true" />จัดการกรรมการ</button>
              </span>
            </template>
          </ResponsiveTable>
        </div>
      </template>
    </template>

    <OpenRoundDialog v-if="!readonly" v-model:visible="openDialog" :has-open-round="Boolean(data?.openRound)" :suggest="suggest" :error="openError" :pending="openPending" @submit="submitOpen" />
    <BulkCommitteeDialog v-if="!readonly" v-model:visible="bulkOpen" :evaluation-ids="selectedIds" @applied="onBulkApplied" />
    <CommitteeDrawer v-if="!readonly" v-model:visible="drawerOpen" :row="drawerRow" @changed="load(true)" />
    <Dialog v-model:visible="extendOpen" modal header="ขยายเวลาทั้งรอบ" :style="{ width: 'min(440px, 95vw)' }">
      <form class="flex flex-col gap-3" @submit.prevent="submitExtend">
        <label class="filter"><span>วันปิดรับของครู</span><input v-model="extendForm.teacherDeadline" type="date" class="text-input" required /></label>
        <label class="filter"><span>วันปิดการประเมินของผู้ประเมิน</span><input v-model="extendForm.evaluatorDeadline" type="date" class="text-input" required /></label>
        <p v-if="extendError" class="text-sm" style="color: var(--brand-700)" role="alert">{{ extendError }}</p>
        <div class="flex justify-end gap-2"><Button type="button" label="ยกเลิก" text severity="secondary" @click="extendOpen = false" /><Button type="submit" label="บันทึก" /></div>
      </form>
    </Dialog>
  </div>
</template>

<style scoped>
.filter { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.filter > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; min-width: 180px; }
.sbtn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); white-space: nowrap; }
.sbtn:hover { border-color: var(--ink); }
.case-link { display: inline-block; font-weight: 500; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); padding: 10px 0; margin: -10px 0; }
.case-link:hover { text-decoration-color: var(--brand-600); }
.pick { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin: -10px 2px -10px -12px; vertical-align: middle; cursor: pointer; }
.pick input { width: 20px; height: 20px; accent-color: var(--brand-600); }
.badge-bad { display: inline-block; margin: 2px 0; font-size: var(--fs-12); padding: 1px 8px; border-radius: 999px; background: var(--brand-50); color: var(--brand-700); }
</style>
