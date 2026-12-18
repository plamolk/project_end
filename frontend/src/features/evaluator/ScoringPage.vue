<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import { IconBook, IconDeviceFloppy } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useAutosave } from '@/composables/useAutosave'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { scoresOf, ratedCount } from '@/domain/score-sheet'
import { maxOfItem, typeOfItem, levelLabel } from '@/domain/groups'
import { gradeOf } from '@/domain/grade'
import { AREA_LABELS, COMPONENT_LABELS } from '@/constants/labels'
import { roleText } from '@/domain/committee'
import { formatThaiDateTime } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import PdfPreview from '@/components/PdfPreview.vue'
import MasterDetail, { neighborKey, resolveItemKey } from '@/components/MasterDetail.vue'
import ScoreItem from './scoring/ScoreItem.vue'
import ScoreSummary from './scoring/ScoreSummary.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const { isMobile } = useBreakpoint()

const state = ref('loading')
const data = ref(null)
const scores = ref(null)
const comment = ref('')
const signature = ref(null)
const assignment = ref(null)
const bookOpen = ref(false)

const caseId = computed(() => route.params.caseId)
const pa = computed(() => data.value?.pa)
const readonly = computed(() => !data.value?.editable || assignment.value?.status === 'confirmed')

const autosave = useAutosave(async (payload) => {
  try {
    assignment.value = await api.evaluator.saveScores(caseId.value, payload)
  } catch (e) {
    toast.add({ severity: 'error', summary: 'บันทึกไม่สำเร็จ', detail: e.message, life: 5000 })
    throw e
  }
})
const autosaveView = computed(() => ({ state: autosave.state.value, savedAt: autosave.savedAt.value }))

const rated = computed(() => (pa.value && scores.value ? ratedCount(pa.value, scores.value) : null))
const total = computed(() => (rated.value ? rated.value.c1Total + rated.value.c2Total + rated.value.c3Total : 0))
const done = computed(() => (rated.value ? rated.value.c1 + rated.value.c2 + rated.value.c3 : 0))
const c2Item = computed(() => data.value?.c2Item || null)
const pickerOf = (item) => ({ max: maxOfItem(pa.value, item), yesNo: typeOfItem(pa.value, item) === 'yes_no' })
const itemById = (id) => pa.value?.indicators.find((i) => i.id === id) || null
const missing = computed(() => total.value - done.value)
const current = computed(() => (pa.value && scores.value ? scoresOf(pa.value, scores.value) : null))

const groups = computed(() => {
  if (!pa.value || !scores.value) return []
  const st = (v) => (typeof v?.level === 'number' ? 'done' : 'empty')
  const metaOf = (item, v) => levelLabel(typeOfItem(pa.value, item), v?.level)
  const meta = (v, item) => metaOf(item, v)
  const std = pa.value.indicators.filter((i) => i.part === 'standard')
  return [
    ...[1, 2, 3].map((area) => ({
      key: `area${area}`,
      label: `องค์ 1 · ${AREA_LABELS[area]}`,
      items: std.filter((i) => i.area === area).map((i) => ({ key: `ind-${i.code}`, label: `${i.code} ${i.title}`, status: st(scores.value.c1[i.id]), meta: meta(scores.value.c1[i.id], i) })),
    })),
    { key: 'challenge', label: 'องค์ 1 · ประเด็นท้าทาย', items: pa.value.indicators.filter((i) => i.part === 'challenge').map((i) => ({ key: `challenge-${i.code}`, label: i.title, status: st(scores.value.c1[i.id]), meta: meta(scores.value.c1[i.id], i) })) },
    { key: 'c2', label: 'องค์ 2', items: c2Item.value ? [{ key: 'c2', label: c2Item.value.title || COMPONENT_LABELS.c2, status: st(scores.value.c2?.[c2Item.value.id]), meta: meta(scores.value.c2?.[c2Item.value.id], c2Item.value) }] : [] },
    { key: 'c3', label: 'องค์ 3', items: data.value.c3Items.map((c) => ({ key: c.id, label: `ข้อ ${c.order} ${c.text}`, status: st(scores.value.c3[c.id]), meta: meta(scores.value.c3[c.id], itemById(c.id)) })) },
    { key: 'summary', label: 'สรุป', items: [{ key: 'summary', label: 'สรุปและยืนยัน', status: assignment.value.status === 'confirmed' ? 'done' : missing.value ? 'locked' : 'empty', countable: false }] },
  ]
})

const selectedKey = computed(() => (state.value === 'ready' ? route.params.itemKey || null : null))
const pathOf = (key) => `/evaluate/${caseId.value}${key ? `/${key}` : ''}`

const selected = computed(() => {
  const k = selectedKey.value || ''
  const p = pa.value
  if (!p) return null
  if (k === 'summary') return { kind: 'summary' }
  if (k === 'c2' && c2Item.value) return { kind: 'c2', ...pickerOf(c2Item.value), value: scores.value.c2?.[c2Item.value.id], selfLevel: data.value.evaluation.self.c2?.[c2Item.value.id]?.level ?? null, descriptions: data.value.levelDescriptions[5] }
  const c3Item = data.value.c3Items.find((c) => c.id === k)
  if (c3Item) {
    const self = data.value.evaluation.self.c3?.[c3Item.id]
    return { kind: 'c3', c3Item, c3Self: self, ...pickerOf(itemById(c3Item.id)), value: scores.value.c3[c3Item.id], selfLevel: self?.level ?? null, descriptions: data.value.levelDescriptions[4] }
  }
  const [part, code] = k.startsWith('ind-') ? ['standard', k.slice(4)] : ['challenge', k.replace('challenge-', '')]
  const indicator = p.indicators.find((i) => i.part === part && i.code === code)
  if (!indicator) return null
  const self = data.value.evaluation.self.c1?.[indicator.id]
  return { kind: 'c1', indicator, entries: p.entries.filter((e) => e.indicatorId === indicator.id), ...pickerOf(indicator), value: scores.value.c1[indicator.id], selfLevel: self?.level ?? null, selfNote: self?.note || '', descriptions: data.value.levelDescriptions[4] }
})

async function load() {
  state.value = 'loading'
  try {
    const res = await api.evaluator.getCase(auth.user.id, caseId.value)
    data.value = res
    assignment.value = res.assignment
    scores.value = structuredClone(res.assignment.scores)
    comment.value = res.assignment.summaryComment || ''
    signature.value = res.assignment.signatureUrl || res.profileSignature || null
    state.value = 'ready'
    syncKey()
  } catch (e) {
    if (e.code === 'FORBIDDEN') { router.replace('/403'); return }
    state.value = e.code === 'NOT_FOUND' ? 'not_found' : 'error'
  }
}

/** ข้อที่ไม่มีอยู่จริงกลับข้อแรก (Review Focus 4) */
function syncKey() {
  if (state.value !== 'ready') return
  const r = resolveItemKey(groups.value, route.params.itemKey || null, isMobile.value)
  if (r.redirect) router.replace(pathOf(r.key))
}

onMounted(load)
watch(() => route.params.itemKey, syncKey)
watch(caseId, (n, o) => { if (n && o && n !== o) load() })

function schedule() {
  autosave.schedule({ scores: scores.value, summaryComment: comment.value })
}
function setValue(value) {
  if (readonly.value) return
  const s = selected.value
  if (s.kind === 'c1') scores.value = { ...scores.value, c1: { ...scores.value.c1, [s.indicator.id]: value } }
  else if (s.kind === 'c2') scores.value = { ...scores.value, c2: { ...scores.value.c2, [c2Item.value.id]: value } }
  else if (s.kind === 'c3') scores.value = { ...scores.value, c3: { ...scores.value.c3, [s.c3Item.id]: value } }
  schedule()
}
function setComment(v) {
  if (readonly.value) return
  comment.value = v
  schedule()
}

async function saveDraft() {
  if (readonly.value) return
  schedule()
  await autosave.flush()
  if (autosave.state.value === 'saved') toast.add({ severity: 'success', summary: 'บันทึกร่างแล้ว', life: 2000 })
}

const { run: confirmResult, pending: confirming } = useSubmitOnce(async () => {
  try {
    await autosave.flush()
    assignment.value = await api.evaluator.confirm(caseId.value, { summaryComment: comment.value, signatureUrl: signature.value || '' })
    toast.add({ severity: 'success', summary: 'ยืนยันผลแล้ว', detail: `ส่งผลการประเมินของ ${data.value.teacher.name} แล้ว`, life: 4000 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'ยืนยันไม่สำเร็จ', detail: e.message, life: 6000 })
  }
})

async function go(step) {
  await autosave.flush()
  const key = neighborKey(groups.value, selectedKey.value, step)
  if (key) router.push(pathOf(key))
}
const navigate = (key) => router.push(pathOf(key))

const bookOptions = { docType: 'pa', components: ['c1', 'c2', 'c3'], attachEvidence: true, signaturePage: true }
const outline = computed(() => (pa.value ? { indicators: pa.value.indicators.filter((i) => i.part === 'standard').map((i) => ({ code: i.code, title: i.title })), hasWorkloadEvidence: true, evidenceCount: pa.value.entries.reduce((n, e) => n + e.evidence.length, 0) } : null))
const breadcrumb = computed(() => [{ label: 'ครูที่ต้องประเมิน', to: '/evaluate' }, { label: data.value?.teacher.name || 'ให้คะแนน' }])
const subtitle = computed(() => {
  const d = data.value
  if (!d) return ''
  return [d.teacher.departmentName && `แผนก${d.teacher.departmentName}`, d.teacher.standingLabel, `ปีงบ ${d.round.label}`, `บทบาทของคุณ: ${roleText(d.assignment)}`].filter(Boolean).join(' · ')
})
</script>

<template>
  <div>
    <PageHeader :title="data ? `ให้คะแนน · ${data.teacher.name}` : 'ให้คะแนน'" :subtitle="subtitle" :breadcrumb="breadcrumb" :autosave="state === 'ready' && !readonly ? autosaveView : null">
      <template v-if="state === 'ready'" #actions>
        <StatusBadge kind="assignment" :value="assignment.status" />
        <button type="button" class="hbtn" @click="bookOpen = true"><IconBook :size="18" aria-hidden="true" />เปิดเล่ม PA</button>
        <button v-if="!readonly" type="button" class="hbtn" @click="saveDraft"><IconDeviceFloppy :size="18" aria-hidden="true" />บันทึกร่าง</button>
      </template>
    </PageHeader>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <EmptyState v-else-if="state === 'not_found'" title="ไม่พบเคสนี้" body="ลิงก์อาจไม่ถูกต้อง หรือเคสถูกย้ายไปแล้ว" action-label="กลับไปรายชื่อครู" action-to="/evaluate" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <template v-else>
      <ReadOnlyBanner v-if="assignment.status === 'confirmed'" :message="`ยืนยันผลแล้วเมื่อ ${formatThaiDateTime(assignment.confirmedAt)} หลังจากนี้แอดมินเท่านั้นที่แก้ไขได้`" />
      <ReadOnlyBanner v-else-if="readonly" message="เลยวันปิดการประเมินแล้ว หน้านี้เป็นอ่านอย่างเดียว ติดต่องานบุคลากรถ้าต้องขอขยายเวลา" />

      <MasterDetail :groups="groups" :selected-key="selectedKey" :progress="{ done, total, label: 'ให้คะแนนแล้ว' }" :base-path="pathOf(null)" list-title="ข้อที่ต้องให้คะแนน" next-label="ข้อถัดไป" @navigate="navigate" @prev="go(-1)" @next="go(1)">
        <template #detail="{ item }">
          <ScoreSummary v-if="selected?.kind === 'summary'" :scores="current" :grade="missing ? null : gradeOf(current.total)" :missing="missing" :comment="comment" :signature="signature" :readonly="readonly" :pending="confirming" @update:comment="setComment" @update:signature="signature = $event" @confirm="confirmResult" />
          <ScoreItem
            v-else-if="selected"
            :key="item.key"
            :kind="selected.kind"
            :item-key="item.key"
            :indicator="selected.indicator"
            :entries="selected.entries"
            :challenge="pa.challenge"
            :c2-self="{ tasks: data.evaluation.self.c2Tasks || [] }"
            :c3-item="selected.c3Item"
            :c3-self="selected.c3Self"
            :self-level="selected.selfLevel"
            :self-note="selected.selfNote"
            :value="selected.value"
            :max="selected.max"
            :yes-no="selected.yesNo"
            :descriptions="selected.descriptions"
            :readonly="readonly"
            @update:value="setValue"
          />
        </template>
      </MasterDetail>

      <Dialog v-model:visible="bookOpen" modal header="เล่ม PA (ตัวอย่าง)" :style="{ width: 'min(900px, 95vw)' }">
        <PdfPreview :options="bookOptions" :outline="outline" />
      </Dialog>
    </template>
  </div>
</template>

<style scoped>
.hbtn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); }
.hbtn:hover { border-color: var(--ink); }
</style>
