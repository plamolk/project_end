<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { IconPencil } from '@tabler/icons-vue'
import api from '@/api'
import { CAPACITY_LABELS } from '@/constants/labels'
import { formatScore, formatThaiDateTime } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import ScoreEditForm from './scores/ScoreEditForm.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const state = ref('loading')
const board = ref(null)
const logs = ref([])
const editing = ref(null)
const saving = ref(false)
const serverError = ref('')

async function load() {
  try {
    const [b, l] = await Promise.all([api.admin.getScoreBoard(route.query.round || undefined, route.query.teacher || undefined), api.admin.listScoreEdits()])
    board.value = b
    logs.value = l
    if (editing.value) editing.value = b.rows.find((r) => r.assignmentId === editing.value.assignmentId) || null
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)
watch(() => [route.query.round, route.query.teacher], () => { editing.value = null; load() })
const setQuery = (patch) => router.replace({ query: { ...route.query, ...patch } })

async function save(payload) {
  saving.value = true
  serverError.value = ''
  try {
    await api.admin.saveScoreEdit(payload)
    toast.add({ severity: 'success', summary: 'บันทึกการแก้คะแนนแล้ว', life: 3000 })
    editing.value = null
    await load()
  } catch (e) {
    serverError.value = e.message
  } finally {
    saving.value = false
  }
}

const logColumns = [
  { key: 'at', label: 'วันเวลา' },
  { key: 'adminName', label: 'ผู้แก้' },
  { key: 'teacher', label: 'ครู / รอบ', primary: true },
  { key: 'itemLabel', label: 'รายการที่แก้' },
  { key: 'change', label: 'เดิม → ใหม่' },
  { key: 'reason', label: 'เหตุผล' },
]
const logRows = computed(() => logs.value)
</script>

<template>
  <div>
    <PageHeader title="แก้ไขคะแนนและประวัติ" subtitle="แอดมินแก้คะแนนของผู้ประเมินได้ทุกเวลา ต้องระบุเหตุผลทุกครั้ง" />
    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <div v-else class="grid gap-6 grid-cols-[minmax(0,1fr)]">
      <div class="flex flex-wrap gap-3">
        <label class="field"><span>ปีงบ / รอบ</span>
          <select class="text-input" :value="board.roundId" @change="setQuery({ round: $event.target.value, teacher: undefined })"><option v-for="r in board.rounds" :key="r.id" :value="r.id">{{ r.label }}</option></select>
        </label>
        <label class="field"><span>ครู</span>
          <select class="text-input" data-test="teacher-select" :value="board.teacherId" @change="setQuery({ teacher: $event.target.value })"><option v-for="t in board.teachers" :key="t.id" :value="t.id">{{ t.name }}</option></select>
        </label>
      </div>

      <section v-if="board.teacherId" class="grid gap-4 grid-cols-[minmax(0,1fr)]">
        <div data-test="board-total" class="card p-5 flex flex-wrap items-center gap-4">
          <div>
            <p class="text-sm text-2">ผลรวมปัจจุบัน · {{ board.teachers.find((t) => t.id === board.teacherId)?.name }} · ปีงบ {{ board.roundLabel }}</p>
            <p class="num font-semibold" style="font-size: var(--fs-30); color: var(--brand-700)">{{ formatScore(board.average?.total) }}</p>
          </div>
          <StatusBadge v-if="board.grade" kind="grade" :value="board.grade.key" />
          <p v-else class="text-sm text-2">ยังไม่มีผู้ประเมินที่ยืนยันผล</p>
          <RouterLink :to="`/hr/cases/${board.evaluationId}`" class="sbtn no-underline" style="color: var(--ink)">ดู PA1 หลักฐาน และคะแนนรายข้อ</RouterLink>
        </div>

        <div data-test="score-board" class="card overflow-x-auto">
          <table class="w-full text-sm" style="border-collapse: collapse; min-width: 640px">
            <caption class="sr-only">คะแนนรายผู้ประเมิน</caption>
            <thead><tr style="background: var(--surface-2)"><th scope="col" class="px-4 py-3 text-left">ผู้ประเมิน</th><th scope="col" class="px-4 py-3 text-right">องค์ 1</th><th scope="col" class="px-4 py-3 text-right">องค์ 2</th><th scope="col" class="px-4 py-3 text-right">องค์ 3</th><th scope="col" class="px-4 py-3 text-right">รวม</th><th scope="col" class="px-4 py-3"><span class="sr-only">แก้</span></th></tr></thead>
            <tbody>
              <tr v-for="r in board.rows" :key="r.assignmentId" style="border-top: 1px solid var(--line)" :style="editing?.assignmentId === r.assignmentId ? { background: 'var(--brand-50)' } : {}">
                <td class="px-4 py-3">{{ r.evaluatorName }} <span class="block text-xs text-2">{{ CAPACITY_LABELS[r.capacity] }} · <StatusBadge kind="assignment" :value="r.status" /></span></td>
                <td class="px-4 py-3 text-right num">{{ formatScore(r.scores.c1) }}</td>
                <td class="px-4 py-3 text-right num">{{ formatScore(r.scores.c2) }}</td>
                <td class="px-4 py-3 text-right num">{{ formatScore(r.scores.c3) }}</td>
                <td class="px-4 py-3 text-right num font-semibold">{{ formatScore(r.scores.total) }}</td>
                <td class="px-4 py-2 text-right"><button type="button" data-test="edit-scores" class="sbtn" :aria-label="`แก้คะแนนของ ${r.evaluatorName}`" @click="editing = r; serverError = ''"><IconPencil :size="16" aria-hidden="true" />แก้</button></td>
              </tr>
              <tr v-if="board.average" style="border-top: 2px solid var(--line-strong); background: var(--surface-2)">
                <th scope="row" class="px-4 py-3 text-left">ค่าเฉลี่ย (ผู้ประเมินที่ยืนยันแล้ว)</th>
                <td class="px-4 py-3 text-right num">{{ formatScore(board.average.c1) }}</td>
                <td class="px-4 py-3 text-right num">{{ formatScore(board.average.c2) }}</td>
                <td class="px-4 py-3 text-right num">{{ formatScore(board.average.c3) }}</td>
                <td class="px-4 py-3 text-right num font-semibold" style="color: var(--brand-700)">{{ formatScore(board.average.total) }}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        <ScoreEditForm v-if="editing" :key="editing.assignmentId" :row="editing" :items="board.items" :pending="saving" :server-error="serverError" @save="save" @cancel="editing = null" />
      </section>

      <section aria-labelledby="log-title">
        <h2 id="log-title" class="text-lg font-semibold mb-3">ประวัติการแก้ไขคะแนน</h2>
        <div data-test="edit-log">
          <ResponsiveTable :columns="logColumns" :rows="logRows" caption="ประวัติการแก้ไขคะแนน" empty-text="ยังไม่มีการแก้ไขคะแนน">
            <template #cell-at="{ row }"><span class="whitespace-nowrap">{{ formatThaiDateTime(row.at) }}</span></template>
            <template #cell-teacher="{ row }"><span class="block">{{ row.teacherName }}</span><span class="block text-xs text-2">ปีงบ {{ row.roundLabel }} · ผู้ประเมิน {{ row.evaluatorName }}</span></template>
            <template #cell-change="{ row }"><span class="num whitespace-nowrap">{{ row.oldValue }} → {{ row.newValue }}</span></template>
          </ResponsiveTable>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; min-width: min(200px, 100%); max-width: 100%; }
.sbtn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); }
</style>
