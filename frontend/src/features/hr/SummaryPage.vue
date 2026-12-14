<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import { IconFileSpreadsheet, IconPrinter, IconSpeakerphone, IconInfoCircle } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { CAPACITY_LABELS } from '@/constants/labels'
import { formatScore } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import KpiCard from '@/components/KpiCard.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const readonly = computed(() => auth.isReadOnly(route))

const state = ref('loading')
const data = ref(null)
const dept = ref('')
const announceOpen = ref(false)

async function load() {
  state.value = 'loading'
  try {
    data.value = await api.hr.getSummary(route.query.round || undefined, dept.value || undefined)
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)
watch(() => route.query.round, load)
watch(dept, load)
const setRound = (id) => router.replace({ query: { ...route.query, round: id } })

const columns = [
  { key: 'teacher', label: 'ครู', primary: true },
  { key: 'c1', label: 'องค์ 1 (80)', align: 'right' },
  { key: 'c2', label: 'องค์ 2 (10)', align: 'right' },
  { key: 'c3', label: 'องค์ 3 (10)', align: 'right' },
  { key: 'total', label: 'รวม (100)', align: 'right' },
  { key: 'grade', label: 'ระดับ' },
  { key: 'self', label: 'ตนเอง', align: 'right' },
]
const rows = computed(() => (data.value?.rows || []).map((r) => ({ ...r, id: r.evaluationId })))
const announced = computed(() => ['excellent', 'very_good'].map((key) => ({ key, label: data.value.distribution.find((d) => d.key === key).label, people: rows.value.filter((r) => r.grade?.key === key) })))

function backendOnly(what) {
  toast.add({ severity: 'info', summary: what, detail: 'ตัวอย่าง: ไฟล์จริงสร้างโดยระบบหลังเชื่อม backend', life: 4000 })
}
</script>

<template>
  <div>
    <PageHeader title="สรุปคะแนนรวม" :subtitle="data ? `ปีงบประมาณ ${data.roundLabel}` : ''">
      <template v-if="data" #actions>
        <button type="button" class="hbtn" @click="backendOnly('ส่งออก Excel')"><IconFileSpreadsheet :size="18" aria-hidden="true" />ส่งออก Excel</button>
        <button type="button" class="hbtn" @click="backendOnly('พิมพ์สรุป PDF')"><IconPrinter :size="18" aria-hidden="true" />พิมพ์สรุป PDF</button>
        <button type="button" data-test="announce" class="hbtn" @click="announceOpen = true"><IconSpeakerphone :size="18" aria-hidden="true" />ประกาศรายชื่อดีเด่น/ดีมาก</button>
      </template>
    </PageHeader>
    <ReadOnlyBanner v-if="readonly" message="แอดมินดูได้อย่างเดียว · งานบุคลากรเป็นผู้แก้" />

    <SkeletonBlock v-if="state === 'loading' && !data" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <template v-else-if="data">
      <div class="flex flex-wrap gap-3 mb-4">
        <label class="filter"><span>ปีงบ / รอบ</span>
          <select class="text-input" :value="data.roundId" data-test="summary-round" @change="setRound($event.target.value)">
            <option v-for="r in data.rounds" :key="r.id" :value="r.id">{{ r.label }}{{ r.status === 'open' ? ' (เปิดอยู่)' : '' }}</option>
          </select>
        </label>
        <label class="filter"><span>แผนก</span>
          <select v-model="dept" class="text-input" data-test="summary-dept">
            <option value="">ทุกแผนก</option>
            <option v-for="d in data.departments" :key="d.id" :value="d.id">{{ d.name }}</option>
          </select>
        </label>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
        <KpiCard v-for="(d, i) in data.distribution" :key="d.key" :data-test="`grade-${d.key}`" :label="d.label" :value="d.count" suffix="คน" :emphasis="d.key === 'improve' && d.count > 0" :aos-delay="i * 40" />
      </div>
      <p class="flex items-center gap-2 text-sm text-2 mb-4"><IconInfoCircle :size="16" aria-hidden="true" />คะแนนสุดท้าย = ค่าเฉลี่ยของผู้ประเมินทุกคน · กดรายละเอียดเพื่อดูคะแนนรายผู้ประเมิน</p>

      <div data-test="hr-summary">
        <ResponsiveTable :columns="columns" :rows="rows" expandable caption="คะแนนรวมรายคน" empty-text="ไม่มีครูในรอบหรือแผนกนี้">
          <template #cell-teacher="{ row }">
            <RouterLink data-test="case-link" :to="`/hr/cases/${row.evaluationId}`" class="case-link">{{ row.teacher.name }}</RouterLink>
            <span class="block text-xs text-2">{{ row.departmentName && `แผนก${row.departmentName}` }}</span>
          </template>
          <template #cell-c1="{ row }">{{ formatScore(row.scores?.c1) }}</template>
          <template #cell-c2="{ row }">{{ formatScore(row.scores?.c2) }}</template>
          <template #cell-c3="{ row }">{{ formatScore(row.scores?.c3) }}</template>
          <template #cell-total="{ row }"><strong>{{ formatScore(row.scores?.total) }}</strong></template>
          <template #cell-grade="{ row }">
            <StatusBadge v-if="row.grade" kind="grade" :value="row.grade.key" />
            <span v-else class="text-xs text-2">รอผู้ประเมินยืนยันครบ</span>
          </template>
          <template #cell-self="{ row }">{{ formatScore(row.selfTotal) }}</template>
          <template #expanded="{ row }">
            <div data-test="evaluator-breakdown" class="overflow-x-auto">
              <p v-if="!row.evaluators.length" class="text-sm text-2 py-2">ยังไม่มีผู้ประเมินที่ยืนยันผล</p>
              <table v-else class="w-full text-sm" style="border-collapse: collapse; min-width: 520px">
                <caption class="sr-only">คะแนนรายผู้ประเมินของ {{ row.teacher.name }}</caption>
                <thead><tr><th scope="col" class="py-2 text-left">ผู้ประเมิน</th><th scope="col" class="py-2 text-right">องค์ 1</th><th scope="col" class="py-2 text-right">องค์ 2</th><th scope="col" class="py-2 text-right">องค์ 3</th><th scope="col" class="py-2 text-right">รวม</th></tr></thead>
                <tbody>
                  <tr v-for="(e, i) in row.evaluators" :key="i" style="border-top: 1px solid var(--line)">
                    <td class="py-2">{{ e.name }} <span class="text-xs text-2">· {{ CAPACITY_LABELS[e.capacity] }}</span></td>
                    <td class="py-2 text-right num">{{ formatScore(e.scores.c1) }}</td>
                    <td class="py-2 text-right num">{{ formatScore(e.scores.c2) }}</td>
                    <td class="py-2 text-right num">{{ formatScore(e.scores.c3) }}</td>
                    <td class="py-2 text-right num">{{ formatScore(e.scores.total) }}</td>
                  </tr>
                </tbody>
              </table>
              <p v-if="row.scores" class="text-sm font-semibold mt-2 text-right" style="color: var(--brand-700)">→ เฉลี่ย {{ formatScore(row.scores.total) }}</p>
            </div>
          </template>
        </ResponsiveTable>
      </div>
    </template>

    <Dialog v-model:visible="announceOpen" modal header="ประกาศรายชื่อผู้ได้ระดับดีเด่นและดีมาก (ตัวอย่าง)" :style="{ width: 'min(560px, 95vw)' }">
      <div v-if="data" data-test="announce-list" class="flex flex-col gap-4">
        <p class="text-sm text-2">ปีงบประมาณ {{ data.roundLabel }} · รูปแบบประกาศจริงรอคำตอบอาจารย์ (Q10)</p>
        <section v-for="g in announced" :key="g.key">
          <h3 class="font-semibold">ระดับ{{ g.label }} ({{ g.people.length }} คน)</h3>
          <ol v-if="g.people.length" class="m-0 mt-1 pl-6">
            <li v-for="p in g.people" :key="p.evaluationId">{{ p.teacher.name }} <span class="text-sm text-2">· {{ p.departmentName }} · {{ formatScore(p.scores.total) }}</span></li>
          </ol>
          <p v-else class="text-sm text-2">ไม่มี</p>
        </section>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.filter { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.filter > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; min-width: 180px; }
.hbtn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); }
.hbtn:hover { border-color: var(--ink); }
.case-link { display: inline-block; font-weight: 500; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); padding: 10px 0; margin: -10px 0; }
.case-link:hover { text-decoration-color: var(--brand-600); }
</style>
