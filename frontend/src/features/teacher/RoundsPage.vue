<script setup>
import { computed, onMounted, ref } from 'vue'
import { IconAlertTriangle, IconArrowRight, IconBell, IconCalendarEvent, IconFileText } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { STANDING_LABELS } from '@/constants/labels'
import { formatThaiDate, formatThaiDateTime, formatScore, daysLeft } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import StatusStepper from '@/components/StatusStepper.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'

const auth = useAuthStore()
const data = ref(null)
const state = ref('loading')

async function load() {
  state.value = 'loading'
  try {
    data.value = await api.teacher.getDashboard(auth.user.id)
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)

const subtitle = computed(() => {
  const p = data.value?.profile
  if (!p) return ''
  return [STANDING_LABELS[p.standing], p.departmentName && `แผนก${p.departmentName}`].filter(Boolean).join(' · ')
})
const left = computed(() => (data.value?.currentRound ? daysLeft(data.value.currentRound.teacherDeadline) : null))
const deadlineText = computed(() => {
  if (left.value === null) return ''
  if (left.value < 0) return 'เลยกำหนดแล้ว'
  if (left.value === 0) return 'วันนี้วันสุดท้าย'
  return `เหลือ ${left.value} วัน`
})
const historyColumns = [
  { key: 'label', label: 'ปีงบ / รอบ', primary: true },
  { key: 'total', label: 'ผลรวม', align: 'right' },
  { key: 'grade', label: 'ระดับ' },
  { key: 'link', label: 'บทสรุป' },
]
</script>

<template>
  <div>
    <PageHeader title="รอบประเมินของฉัน" :subtitle="data ? `${data.profile.name} · ${subtitle}` : ''" />

    <div v-if="state === 'loading'" class="grid gap-4">
      <SkeletonBlock :lines="5" />
      <SkeletonBlock :lines="3" />
    </div>
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <div v-else class="grid gap-6 grid-cols-[minmax(0,1fr)]">
      <section v-if="data.currentRound" class="card p-5 sm:p-6" data-aos="fade-up" aria-labelledby="current-round">
        <div class="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <p class="text-sm text-2">รอบปัจจุบัน</p>
            <h2 id="current-round" class="text-xl font-semibold">ปีงบประมาณ {{ data.currentRound.label }}</h2>
            <p class="flex items-center gap-1 text-sm text-2 mt-1">
              <IconCalendarEvent :size="16" aria-hidden="true" />
              ปิดรับของครู {{ formatThaiDate(data.currentRound.teacherDeadline) }}
              <span class="font-medium" :style="{ color: left !== null && left <= 14 ? 'var(--brand-700)' : 'var(--text-2)' }">({{ deadlineText }})</span>
            </p>
          </div>
          <RouterLink v-if="data.nextAction" data-test="next-action" :to="data.nextAction.to" class="primary-link">{{ data.nextAction.label }}</RouterLink>
        </div>

        <StatusStepper :steps="data.steps" />

        <RouterLink v-if="data.signedFileMissing" :to="`/me/pa/${data.currentRound.fiscalYear}/signed`" class="warn mt-4">
          <IconAlertTriangle :size="20" class="shrink-0" aria-hidden="true" />
          <span class="flex-1"><strong>ยังไม่ได้แนบไฟล์ PA ที่ลงนามแล้ว</strong> ดาวน์โหลดร่าง PA1 ให้ผู้อำนวยการลงนาม แล้วสแกนแนบกลับ</span>
          <IconArrowRight :size="18" class="shrink-0" aria-hidden="true" />
        </RouterLink>
      </section>
      <EmptyState v-else title="ไม่มีรอบประเมินที่เปิดสำหรับคุณตอนนี้" body="รอบประเมินเปิดตามวิทยฐานะที่งานบุคลากรกำหนด ถ้าคิดว่าควรมี ติดต่องานบุคลากร" />

      <div class="grid gap-6 lg:grid-cols-3">
        <section class="lg:col-span-2" data-aos="fade-up" data-aos-delay="60" aria-labelledby="history-title">
          <h2 id="history-title" class="text-lg font-semibold mb-3">ประวัติรอบที่ผ่านมา</h2>
          <div data-test="history">
            <ResponsiveTable :columns="historyColumns" :rows="data.history" row-key="roundId" caption="ประวัติผลการประเมิน" empty-text="ยังไม่มีรอบที่ประเมินเสร็จ">
              <template #cell-total="{ row }"><span class="num font-semibold">{{ formatScore(row.total) }}</span></template>
              <template #cell-grade="{ row }"><StatusBadge kind="grade" :value="row.gradeKey" /></template>
              <template #cell-link="{ row }">
                <RouterLink :to="`/me/summary?round=${row.roundId}`" class="inline-flex items-center gap-1" style="min-height: 44px"><IconFileText :size="16" aria-hidden="true" />ดูบทสรุป</RouterLink>
              </template>
            </ResponsiveTable>
          </div>
        </section>

        <section data-aos="fade-up" data-aos-delay="120" aria-labelledby="notif-title">
          <h2 id="notif-title" class="text-lg font-semibold mb-3">การแจ้งเตือนล่าสุด</h2>
          <ul v-if="data.notifications.length" class="card m-0 p-0 list-none">
            <li v-for="n in data.notifications" :key="n.id" data-test="dash-notification" class="notif">
              <IconBell :size="18" class="shrink-0 mt-0.5" :style="{ color: n.read ? 'var(--text-3)' : 'var(--brand-600)' }" aria-hidden="true" />
              <div class="min-w-0">
                <RouterLink :to="n.to" class="block" :class="{ 'font-medium': !n.read }">{{ n.text }}<span v-if="!n.read" class="sr-only"> (ยังไม่อ่าน)</span></RouterLink>
                <p class="text-xs text-2 mt-0.5">{{ formatThaiDateTime(n.createdAt) }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="card p-5 text-sm text-2">ยังไม่มีการแจ้งเตือน</p>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.primary-link { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; font-weight: 500; text-decoration: none; }
.primary-link:hover { background: var(--brand-700); }
.warn { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: var(--radius-control); background: var(--warning-50); color: var(--warning-700); border: 1px solid #F1DDAF; text-decoration: none; }
.notif { display: flex; gap: 10px; padding: 12px 16px; }
.notif + .notif { border-top: 1px solid var(--line); }
.notif a { color: var(--ink); text-decoration: none; display: block; padding: 10px 0; margin: -10px 0; }
.notif a:hover { text-decoration: underline; }
</style>
