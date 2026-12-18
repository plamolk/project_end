<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'
import Button from 'primevue/button'
import { IconInfoCircle, IconCircleCheck, IconDownload } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useAutosave } from '@/composables/useAutosave'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { scoresOf, ratedCount } from '@/domain/score-sheet'
import { maxOfItem, typeOfItem, levelLabel } from '@/domain/groups'
import { AREA_LABELS } from '@/constants/labels'
import { formatThaiDateTime } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import MasterDetail, { neighborKey, resolveItemKey } from '@/components/MasterDetail.vue'
import SalaryKpis from './salary/SalaryKpis.vue'
import C1SelfItem from './salary/C1SelfItem.vue'
import C2Panel from './salary/C2Panel.vue'
import C3Panel from './salary/C3Panel.vue'
import DocumentDialog from './documents/DocumentDialog.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()
const { isMobile } = useBreakpoint()

const state = ref('loading')
const errorMessage = ref('')
const data = ref(null)
const self = ref(null)
const evaluation = ref(null)

// ชื่อองค์ประกอบตาม ว 23 · คะแนนเต็มมาจากหมวดใน PA นี้ (งานบุคลากรแก้ได้)
const TAB_DEFS = [
  { key: 'c1', label: 'องค์ 1', name: 'ผลการปฏิบัติงานตามมาตรฐานตำแหน่ง', fallback: 80 },
  { key: 'c2', label: 'องค์ 2', name: 'การมีส่วนร่วมในการพัฒนาการศึกษา', fallback: 10 },
  { key: 'c3', label: 'องค์ 3', name: 'วินัย คุณธรรม จริยธรรม จรรยาบรรณ', fallback: 10 },
]
const tab = computed(() => (['c1', 'c2', 'c3'].includes(route.query.tab) ? route.query.tab : 'c1'))
const roundId = computed(() => data.value?.round.id)
const pa = computed(() => data.value?.pa)
const editable = computed(() => Boolean(data.value?.editable))

const autosave = useAutosave(async (payload) => {
  try {
    const saved = await api.teacher.saveSalary(evaluation.value.id, payload)
    evaluation.value = { ...saved, self: self.value }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'บันทึกไม่สำเร็จ', detail: e.message, life: 5000 })
    throw e
  }
})
const autosaveView = computed(() => ({ state: autosave.state.value, savedAt: autosave.savedAt.value }))

const scores = computed(() => (pa.value && self.value ? scoresOf(pa.value, self.value) : null))
const TABS = computed(() => TAB_DEFS.map((t) => ({ ...t, full: `${t.name} · ${scores.value?.full?.[t.key] ?? t.fallback}` })))
const rated = computed(() => (pa.value && self.value ? ratedCount(pa.value, self.value) : null))

const groups = computed(() => {
  if (!pa.value || !self.value) return []
  const lv = (id) => self.value.c1?.[id]?.level
  const status = (id) => (typeof lv(id) === 'number' ? 'done' : 'empty')
  const meta = (i) => levelLabel(typeOfItem(pa.value, i), lv(i.id))
  const std = pa.value.indicators.filter((i) => i.part === 'standard')
  return [
    ...[1, 2, 3].map((area) => ({
      key: `area${area}`,
      label: AREA_LABELS[area],
      items: std.filter((i) => i.area === area).map((i) => ({ key: `ind-${i.code}`, label: `${i.code} ${i.title}`, status: status(i.id), meta: meta(i) })),
    })),
    {
      key: 'challenge',
      label: 'ประเด็นท้าทาย',
      items: pa.value.indicators.filter((i) => i.part === 'challenge').map((i) => ({ key: `challenge-${i.code}`, label: i.title, status: status(i.id), meta: meta(i) })),
    },
  ]
})

const selectedKey = computed(() => (state.value === 'ready' && tab.value === 'c1' ? route.params.itemKey || null : null))
const selectedIndicator = computed(() => {
  const k = selectedKey.value || ''
  const [part, code] = k.startsWith('ind-') ? ['standard', k.slice(4)] : ['challenge', k.replace('challenge-', '')]
  return pa.value?.indicators.find((i) => i.part === part && i.code === code) || null
})
const pathOf = (key) => `/me/salary/${roundId.value}${key ? `/${key}` : ''}`

async function load() {
  state.value = 'loading'
  try {
    const res = await api.teacher.getSalary(auth.user.id, route.params.roundId || undefined)
    data.value = res
    evaluation.value = res.evaluation
    self.value = res.evaluation ? structuredClone(res.evaluation.self) : null
    state.value = res.evaluation ? 'ready' : 'pa_pending'
    syncKey()
  } catch (e) {
    errorMessage.value = e.message
    state.value = e.code === 'NOT_FOUND' ? 'not_found' : 'error'
  }
}

/** ข้อที่ไม่มีอยู่จริงกลับข้อแรก (Review Focus 4) · แท็บองค์ 2–3 ไม่ใช้ itemKey */
function syncKey() {
  if (!data.value) return
  const roundInUrl = route.params.roundId === roundId.value
  if (state.value !== 'ready' || tab.value !== 'c1') {
    if (!roundInUrl) router.replace({ path: pathOf(null), query: route.query })
    return
  }
  const r = resolveItemKey(groups.value, route.params.itemKey || null, isMobile.value)
  if (r.redirect || !roundInUrl) router.replace({ path: pathOf(r.key), query: route.query })
}

onMounted(load)
watch(() => [route.params.itemKey, route.query.tab], syncKey)
watch(() => route.params.roundId, (next, prev) => {
  if (next && prev && next !== prev) load()
})

function updateSelf(patch) {
  if (!editable.value) return
  self.value = { ...self.value, ...patch }
  autosave.schedule({ self: self.value })
}
const setC1 = (id, value) => updateSelf({ c1: { ...self.value.c1, [id]: value } })

// องค์ 2: ระดับเก็บที่ข้อของหมวด · งานที่ได้รับมอบหมายเก็บแยก (c2Tasks)
const c2Item = computed(() => data.value?.c2Item || null)
const c2View = computed(() => ({ level: self.value?.c2?.[c2Item.value?.id]?.level ?? null, tasks: self.value?.c2Tasks || [] }))
function setC2(v) {
  const id = c2Item.value?.id
  updateSelf({ c2: id ? { ...self.value.c2, [id]: { ...(self.value.c2?.[id] || {}), level: v.level ?? null } } : self.value.c2, c2Tasks: v.tasks || [] })
}
const pickerOf = (item) => ({ max: maxOfItem(pa.value, item), yesNo: typeOfItem(pa.value, item) === 'yes_no' })
const c3Picker = computed(() => (pa.value && data.value?.c3Items?.length ? pickerOf(pa.value.indicators.find((i) => i.id === data.value.c3Items[0].id)) : { max: 4, yesNo: false }))

async function go(step) {
  await autosave.flush()
  const key = neighborKey(groups.value, selectedKey.value, step)
  if (key) router.push(pathOf(key))
}
const navigate = (key) => router.push(pathOf(key))
const tabTo = (key) => ({ path: key === 'c1' ? pathOf(route.params.itemKey || null) : pathOf(null), query: key === 'c1' ? {} : { tab: key } })

const missingText = computed(() => {
  if (!rated.value) return []
  const out = []
  const c1 = rated.value.c1Total - rated.value.c1
  const c3 = rated.value.c3Total - rated.value.c3
  if (c1) out.push(`องค์ 1 ยังไม่ประเมิน ${c1} ข้อ`)
  if (rated.value.c2 < rated.value.c2Total) out.push('องค์ 2 ยังไม่เลือกระดับ')
  if (c3) out.push(`องค์ 3 ยังไม่ประเมิน ${c3} ข้อ`)
  return out
})

const { run: submit, pending: submitting } = useSubmitOnce(async () => {
  try {
    await autosave.flush()
    const saved = await api.teacher.submitSalary(evaluation.value.id)
    evaluation.value = { ...saved, self: self.value }
    toast.add({ severity: 'success', summary: 'ส่งให้ผู้ประเมินแล้ว', detail: 'ยังแก้ได้จนกว่าผู้ประเมินคนแรกเริ่มให้คะแนน', life: 4000 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'ส่งไม่สำเร็จ', detail: e.message, life: 6000 })
  }
})

function askSubmit() {
  confirm.require({
    header: 'ยืนยันส่งให้ผู้ประเมิน',
    message: 'หลังส่ง ยังแก้ไขได้จนกว่าผู้ประเมินคนแรกจะเริ่มให้คะแนน แล้วแบบนี้จะล็อก',
    acceptLabel: 'ยืนยันส่ง',
    rejectLabel: 'ยกเลิก',
    accept: () => submit(),
  })
}

const lockMessage = computed(() => ({
  started: 'ล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน',
  deadline: 'เลยวันปิดรับของครูแล้ว หน้านี้เป็นอ่านอย่างเดียว ถ้าต้องแก้ไข ติดต่องานบุคลากรเพื่อขอขยายเวลา',
  completed: 'รอบนี้ประเมินเสร็จแล้ว ดูผลได้ในหน้าบทสรุป',
}[data.value?.lockReason] || ''))
const breadcrumb = [{ label: 'รอบประเมินของฉัน', to: '/me/rounds' }, { label: 'ประเมินเลื่อนขั้น' }]
const docOpen = ref(false)
async function openDoc() {
  await autosave.flush()
  docOpen.value = true
}
</script>

<template>
  <div>
    <PageHeader title="ประเมินเลื่อนขั้นเงินเดือน" :subtitle="data ? `ปีงบประมาณ ${data.round.label}` : ''" :breadcrumb="breadcrumb" :autosave="state === 'ready' ? autosaveView : null">
      <template v-if="evaluation" #actions>
        <StatusBadge kind="salary" :value="evaluation.status" />
        <button type="button" data-test="open-self-doc" class="doc-btn" @click="openDoc"><IconDownload :size="18" aria-hidden="true" />ดาวน์โหลดแบบประเมินตนเอง</button>
      </template>
    </PageHeader>

    <DocumentDialog v-if="evaluation" v-model:visible="docOpen" header="ดาวน์โหลดแบบประเมินตนเอง" :types="['self']" :round-id="data.round.id" />
    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <EmptyState v-else-if="state === 'not_found'" title="ไม่พบรอบประเมินนี้" body="ลิงก์อาจไม่ถูกต้อง หรือคุณไม่ได้อยู่ในรอบประเมินนี้" action-label="กลับหน้าแรก" action-to="/me/rounds" />
    <EmptyState v-else-if="state === 'pa_pending'" title="ทำ PA1 ให้เสร็จก่อน" body="หน้าประเมินเลื่อนขั้นจะเปิดเมื่อส่ง PA1 ของปีงบนี้แล้ว" action-label="ไปทำ PA1" :action-to="`/me/pa/${data.round.fiscalYear}`" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <template v-else>
      <ReadOnlyBanner v-if="lockMessage" :message="lockMessage" />
      <p v-else-if="evaluation.status === 'submitted'" class="flex items-start gap-2 text-sm rounded-md px-4 py-3 mb-4" style="background: var(--info-50); color: var(--info-700)" role="status">
        <IconInfoCircle :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />
        ส่งให้ผู้ประเมินแล้วเมื่อ {{ formatThaiDateTime(evaluation.submittedAt) }} ยังแก้ได้จนกว่าผู้ประเมินคนแรกเริ่มให้คะแนน
      </p>

      <SalaryKpis :scores="scores" :rated="rated" class="mb-5" />

      <nav class="tabs mb-5" aria-label="องค์ประกอบ">
        <RouterLink v-for="t in TABS" :key="t.key" :to="tabTo(t.key)" class="tab" :class="{ on: tab === t.key }" :aria-current="tab === t.key ? 'page' : undefined">
          <span class="font-semibold">{{ t.label }}</span>
          <span class="text-xs hidden sm:block">{{ t.full }}</span>
        </RouterLink>
      </nav>

      <MasterDetail v-if="tab === 'c1'" :groups="groups" :selected-key="selectedKey" :progress="{ done: rated.c1, total: rated.c1Total, label: 'ประเมินแล้ว' }" :base-path="pathOf(null)" list-title="ตัวชี้วัดองค์ 1" :next-label="'ข้อถัดไป'" @navigate="navigate" @prev="go(-1)" @next="go(1)">
        <template #detail="{ item }">
          <C1SelfItem
            v-if="selectedIndicator"
            :key="item.key"
            :indicator="selectedIndicator"
            :entries="pa.entries.filter((e) => e.indicatorId === selectedIndicator.id)"
            :challenge="pa.challenge"
            :value="self.c1[selectedIndicator.id]"
            :descriptions="data.levelDescriptions[4]"
            v-bind="pickerOf(selectedIndicator)"
            :readonly="!editable"
            :edit-path="`/me/pa/${data.round.fiscalYear}/${item.key}`"
            :submitted-at="evaluation.submittedAt"
            @update:value="setC1(selectedIndicator.id, $event)"
          />
        </template>
      </MasterDetail>
      <C2Panel v-else-if="tab === 'c2'" :value="c2View" :descriptions="data.levelDescriptions[5]" v-bind="c2Item ? pickerOf(c2Item) : {}" :full-score="scores?.full?.c2 ?? 10" :readonly="!editable" @update:value="setC2" />
      <C3Panel v-else :items="data.c3Items" :value="self.c3" :descriptions="data.levelDescriptions[4]" v-bind="c3Picker" :full-score="scores?.full?.c3 ?? 10" :readonly="!editable" @update:value="updateSelf({ c3: $event })" />

      <section v-if="editable && evaluation.status === 'draft'" class="card p-5 sm:p-6 mt-6 flex flex-col gap-3" aria-labelledby="send-title">
        <h2 id="send-title" class="text-lg font-semibold">ส่งให้ผู้ประเมิน</h2>
        <ul v-if="missingText.length" data-test="salary-missing" class="m-0 pl-5 text-sm" style="color: var(--warning-700)">
          <li v-for="m in missingText" :key="m">{{ m }}</li>
        </ul>
        <p v-else class="flex items-center gap-2 text-sm" style="color: var(--success-700)"><IconCircleCheck :size="18" aria-hidden="true" />ประเมินตนเองครบทั้ง 3 องค์แล้ว</p>
        <div>
          <Button data-test="submit-salary" label="ส่งให้ผู้ประเมิน" :disabled="missingText.length > 0 || submitting" :loading="submitting" @click="askSubmit" />
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.doc-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); }
.doc-btn:hover { border-color: var(--ink); }
.tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--line); overflow-x: auto; }
.tab { display: flex; flex-direction: column; justify-content: center; min-height: 48px; padding: 6px 16px; color: var(--text-2); text-decoration: none; border-bottom: 3px solid transparent; margin-bottom: -1px; white-space: nowrap; }
.tab:hover { color: var(--ink); }
.tab.on { color: var(--brand-700); border-bottom-color: var(--brand-600); }
</style>
