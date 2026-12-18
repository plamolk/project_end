<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconCalendarEvent, IconChevronRight } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { roleText } from '@/domain/committee'
import { formatThaiDate, daysLeft } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const state = ref('loading')
const data = ref(null)

async function load() {
  state.value = 'loading'
  try {
    data.value = await api.evaluator.getQueue(auth.user.id)
    state.value = 'ready'
  } catch (e) {
    state.value = e.code === 'NOT_FOUND' ? 'empty' : 'error'
  }
}
onMounted(load)

const FILTERS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'pending', label: 'ยังไม่ประเมิน' },
  { key: 'draft', label: 'บันทึกร่าง' },
  { key: 'confirmed', label: 'ยืนยันแล้ว' },
]
const filter = computed(() => (['pending', 'draft', 'confirmed'].includes(route.query.status) ? route.query.status : 'all'))
const rows = computed(() => (data.value?.items || []).filter((i) => filter.value === 'all' || i.status === filter.value).map((i) => ({ ...i, id: i.assignmentId })))
const setFilter = (key) => router.replace({ query: key === 'all' ? {} : { status: key } })

const left = computed(() => (data.value ? daysLeft(data.value.deadline) : null))
const ACTION = { pending: 'ให้คะแนน', draft: 'ทำต่อ', confirmed: 'ดูผล' }
const columns = [
  { key: 'teacher', label: 'ครู', primary: true },
  { key: 'role', label: 'บทบาทของคุณ' },
  { key: 'teacherSubmitted', label: 'ครูส่งแล้ว' },
  { key: 'status', label: 'สถานะของคุณ' },
  { key: 'action', label: 'ดำเนินการ' },
]
</script>

<template>
  <div>
    <PageHeader title="ครูที่ต้องประเมิน" :subtitle="data ? `ปีงบประมาณ ${data.round.label}` : ''" />
    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <EmptyState v-else-if="state === 'empty'" title="ยังไม่มีรอบประเมินที่เปิดอยู่" />

    <template v-else>
      <p class="flex items-center gap-1 text-sm text-2 mb-4">
        <IconCalendarEvent :size="16" aria-hidden="true" />ปิดการประเมิน {{ formatThaiDate(data.deadline) }}
        <span class="font-medium" :style="{ color: left !== null && left <= 7 ? 'var(--brand-700)' : 'var(--text-2)' }">({{ left < 0 ? 'เลยกำหนดแล้ว' : left === 0 ? 'วันนี้วันสุดท้าย' : `เหลือ ${left} วัน` }})</span>
      </p>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5" role="group" aria-label="กรองตามสถานะ">
        <button v-for="(f, i) in FILTERS" :key="f.key" type="button" :data-test="`count-${f.key}`" class="count card" :class="{ on: filter === f.key }" :aria-pressed="filter === f.key" @click="setFilter(f.key)">
          <span class="text-sm text-2">{{ f.label }}</span>
          <span class="num text-3xl font-semibold">{{ data.counts[f.key] }}</span>
        </button>
      </div>

      <div data-test="queue">
        <ResponsiveTable :columns="columns" :rows="rows" caption="รายชื่อครูที่ต้องประเมิน" empty-text="ไม่มีครูในสถานะนี้">
          <template #cell-teacher="{ row }">
            <span class="block font-medium">{{ row.teacher.name }}</span>
            <span class="block text-xs text-2">{{ [row.departmentName && `แผนก${row.departmentName}`, row.standingLabel].filter(Boolean).join(' · ') }}</span>
          </template>
          <template #cell-role="{ row }">{{ roleText(row) }}</template>
          <template #cell-teacherSubmitted="{ row }">
            <span :style="{ color: row.teacherSubmitted ? 'var(--success-700)' : 'var(--text-2)' }">{{ row.teacherSubmitted ? 'ส่งแล้ว' : 'ยังไม่ส่ง' }}</span>
          </template>
          <template #cell-status="{ row }">
            <span class="inline-flex flex-wrap items-center gap-2">
              <StatusBadge kind="assignment" :value="row.status" />
              <span v-if="row.teacherSubmitted && row.status !== 'confirmed'" class="text-xs text-2 num">{{ row.progress.done }} / {{ row.progress.total }} ข้อ</span>
            </span>
          </template>
          <template #cell-action="{ row }">
            <span v-if="!row.committeeComplete" data-test="case-action" class="action disabled" aria-disabled="true">รอครบกรรมการ</span>
            <RouterLink v-else-if="row.teacherSubmitted" data-test="case-action" :to="`/evaluate/${row.assignmentId}`" class="action" :class="{ primary: row.status !== 'confirmed' }">{{ ACTION[row.status] }}</RouterLink>
            <span v-else data-test="case-action" class="action disabled" aria-disabled="true">รอครูส่ง</span>
          </template>
          <template #mobile-card="{ row }">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold">{{ row.teacher.name }}</p>
                <p class="text-xs text-2">{{ [row.departmentName && `แผนก${row.departmentName}`, row.standingLabel].filter(Boolean).join(' · ') }}</p>
                <p class="text-xs text-2 mt-1">บทบาทของคุณ: {{ roleText(row) }}</p>
              </div>
              <StatusBadge kind="assignment" :value="row.status" />
            </div>
            <div class="flex items-center justify-between gap-3 mt-3">
              <span class="text-sm" :style="{ color: row.teacherSubmitted ? 'var(--success-700)' : 'var(--text-2)' }">{{ row.teacherSubmitted ? `ครูส่งแล้ว · ${row.progress.done} / ${row.progress.total} ข้อ` : 'ครูยังไม่ส่ง' }}</span>
              <span v-if="!row.committeeComplete" data-test="case-action" class="action disabled" aria-disabled="true">รอครบกรรมการ</span>
              <RouterLink v-else-if="row.teacherSubmitted" data-test="case-action" :to="`/evaluate/${row.assignmentId}`" class="action" :class="{ primary: row.status !== 'confirmed' }">{{ ACTION[row.status] }}<IconChevronRight :size="16" aria-hidden="true" /></RouterLink>
              <span v-else data-test="case-action" class="action disabled" aria-disabled="true">รอครูส่ง</span>
            </div>
          </template>
        </ResponsiveTable>
      </div>
    </template>
  </div>
</template>

<style scoped>
.count { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 14px 16px; text-align: left; min-height: 80px; }
.count:hover { border-color: var(--ink); }
.count.on { border-color: var(--brand-600); box-shadow: inset 0 0 0 1px var(--brand-600); }
.count.on .num { color: var(--brand-700); }
.action { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 14px; border-radius: var(--radius-control); border: 1px solid var(--line-strong); text-decoration: none; color: var(--ink); white-space: nowrap; font-size: var(--fs-14); }
.action.primary { background: var(--brand-600); border-color: var(--brand-600); color: #fff; }
.action.primary:hover { background: var(--brand-700); }
.action.disabled { color: var(--text-3); background: var(--surface-2); border-color: var(--line); cursor: not-allowed; }
</style>
