<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { IconInfoCircle } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useAutosave } from '@/composables/useAutosave'
import { paProgress } from '@/domain/pa-progress'
import { isPaTextLocked, isPastDeadline } from '@/domain/status'
import { AREA_LABELS } from '@/constants/labels'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import MasterDetail, { neighborKey, resolveItemKey } from '@/components/MasterDetail.vue'
import BasicInfoEditor from './pa/BasicInfoEditor.vue'
import WorkloadEditor from './pa/WorkloadEditor.vue'
import IndicatorEditor from './pa/IndicatorEditor.vue'
import ChallengeEditor from './pa/ChallengeEditor.vue'
import SignedFilesPanel from './pa/SignedFilesPanel.vue'
import SubmitPanel from './pa/SubmitPanel.vue'
import { useSubmitOnce } from '@/composables/useSubmitOnce'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const { isMobile } = useBreakpoint()

const state = ref('loading')
const errorMessage = ref('')
const draft = ref(null)
const ctx = ref(null)
const dirty = new Set()

const fiscalYear = computed(() => draft.value?.fiscalYear)
const selectedKey = computed(() => (state.value === 'ready' ? route.params.itemKey || null : null))
const pathOf = (key) => (key ? `/me/pa/${fiscalYear.value}/${key}` : `/me/pa/${fiscalYear.value}`)

const autosave = useAutosave(async (patch) => {
  try {
    const saved = await api.teacher.savePa(auth.user.id, fiscalYear.value, patch)
    draft.value = { ...saved, ...pick(draft.value, [...dirty]) }
  } catch (e) {
    toast.add({ severity: 'error', summary: 'บันทึกไม่สำเร็จ', detail: e.message, life: 5000 })
    throw e
  }
})
const autosaveView = computed(() => ({ state: autosave.state.value, savedAt: autosave.savedAt.value }))

function pick(obj, keys) {
  return Object.fromEntries(keys.map((k) => [k, obj[k]]))
}

const lockedText = computed(() => Boolean(draft.value && ctx.value && isPaTextLocked(draft.value, ctx.value.round1Assignments)))
const readonly = computed(() => Boolean(ctx.value && (!ctx.value.roundOpen || isPastDeadline(ctx.value.teacherDeadline))))

const progress = computed(() => (draft.value ? paProgress(draft.value) : { done: 0, total: 0, items: [] }))
const statusOf = (key) => progress.value.items.find((i) => i.key === key)?.status || 'empty'

const groups = computed(() => {
  const pa = draft.value
  if (!pa) return []
  const ind = (part) => pa.indicators.filter((i) => i.part === part)
  const std = ind('standard')
  return [
    { key: 'general', label: 'ข้อมูลเบื้องต้น', items: [{ key: 'basic', label: 'ข้อมูลเบื้องต้น', status: 'done', countable: false }] },
    { key: 'workload', label: 'ภาระงาน', items: ind('workload').map((i) => ({ key: `workload-${i.code}`, label: `${i.code} ${i.title}`, status: statusOf(`workload-${i.code}`) })) },
    ...[1, 2, 3].map((area) => ({
      key: `area${area}`,
      label: AREA_LABELS[area],
      items: std.filter((i) => i.area === area).map((i) => ({ key: `ind-${i.code}`, label: `${i.code} ${i.title}`, status: statusOf(`ind-${i.code}`) })),
    })),
    { key: 'challenge', label: 'ประเด็นท้าทาย', items: ind('challenge').map((i) => ({ key: `challenge-${i.code}`, label: i.title, status: statusOf(`challenge-${i.code}`) })) },
    {
      key: 'finish',
      label: 'ลงนามและส่ง',
      items: [
        { key: 'signed', label: 'ไฟล์ PA ที่ลงนามแล้ว', status: (pa.signedFiles || []).length ? 'done' : 'empty', countable: false },
        { key: 'submit', label: 'ส่ง PA1', status: pa.status === 'submitted' ? 'done' : 'empty', countable: false },
      ],
    },
  ]
})

const editorKind = computed(() => {
  const k = selectedKey.value || ''
  if (k === 'basic') return 'basic'
  if (k.startsWith('workload-')) return 'workload'
  if (k.startsWith('ind-')) return 'indicator'
  if (k.startsWith('challenge-')) return 'challenge'
  return k

})

async function load() {
  state.value = 'loading'
  try {
    const res = await api.teacher.getPa(auth.user.id, route.params.fiscalYear || undefined)
    draft.value = res.pa
    ctx.value = res
    dirty.clear()
    state.value = 'ready'
    syncKey()
  } catch (e) {
    errorMessage.value = e.message
    state.value = e.code === 'NOT_FOUND' ? 'not_found' : 'error'
  }
}

/** ตรวจ itemKey จาก URL · ข้อที่ไม่มีอยู่จริงกลับข้อแรก (Review Focus 4) */
function syncKey() {
  if (state.value !== 'ready') return
  const r = resolveItemKey(groups.value, route.params.itemKey || null, isMobile.value)
  const fyInUrl = String(route.params.fiscalYear || '') === String(fiscalYear.value)
  if (r.redirect || !fyInUrl) router.replace(pathOf(r.key))
}

onMounted(load)
watch(() => route.params.itemKey, syncKey)
watch(() => route.params.fiscalYear, (next, prev) => {
  if (next && prev && String(next) !== String(prev)) load()
})

function update(patch) {
  if (readonly.value) return
  Object.keys(patch).forEach((k) => dirty.add(k))
  draft.value = { ...draft.value, ...patch }
  autosave.schedule(pick(draft.value, [...dirty]))
}

const selectedIndicator = computed(() => {
  const code = (selectedKey.value || '').replace('ind-', '')
  return draft.value?.indicators.find((i) => i.part === 'standard' && i.code === code) || null
})
const indicatorEntries = computed(() => (draft.value?.entries || []).filter((e) => e.indicatorId === selectedIndicator.value?.id))

/** แทนที่รายการของตัวชี้วัดนี้ทั้งชุด (ลำดับรายการในข้อเป็นไปตามที่ครูเรียง) */
function updateEntries(list) {
  const id = selectedIndicator.value.id
  const others = draft.value.entries.filter((e) => e.indicatorId !== id)
  update({ entries: [...others, ...list] })
}

async function go(step) {
  await autosave.flush()
  const key = neighborKey(groups.value, selectedKey.value, step)
  if (key) router.push(pathOf(key))
}

const missing = computed(() => {
  const labels = Object.fromEntries(groups.value.flatMap((g) => g.items.map((i) => [i.key, i.label])))
  return progress.value.items.filter((i) => i.status !== 'done').map((i) => ({ ...i, label: labels[i.key] || i.key }))
})

const { run: submitPa, pending: submitting } = useSubmitOnce(async () => {
  try {
    await autosave.flush()
    const saved = await api.teacher.submitPa(auth.user.id, fiscalYear.value)
    draft.value = { ...draft.value, status: saved.status, submittedAt: saved.submittedAt }
    toast.add({ severity: 'success', summary: 'ส่ง PA1 แล้ว', detail: 'เริ่มประเมินตนเองในหน้าเลื่อนขั้นได้', life: 4000 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'ส่งไม่สำเร็จ', detail: e.message, life: 6000 })
  }
})

function navigate(key) {
  router.push(pathOf(key))
}

const breadcrumb = computed(() => [{ label: 'รอบประเมินของฉัน', to: '/me/rounds' }, { label: 'PA1' }])
</script>

<template>
  <div>
    <PageHeader title="PA1 ข้อตกลงในการพัฒนางาน" :subtitle="fiscalYear ? `ปีงบประมาณ ${fiscalYear}` : ''" :breadcrumb="breadcrumb" :autosave="autosaveView">
      <template v-if="draft" #actions><StatusBadge kind="pa" :value="draft.status" /></template>
    </PageHeader>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <EmptyState v-else-if="state === 'not_found'" :title="errorMessage" body="ตรวจปีงบประมาณในลิงก์อีกครั้ง หรือกลับไปเลือกจากหน้ารอบประเมิน" action-label="กลับรอบประเมินของฉัน" action-to="/me/rounds" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <template v-else>
      <ReadOnlyBanner v-if="readonly" message="เลยวันปิดรับของครูแล้ว หน้านี้เป็นอ่านอย่างเดียว ถ้าต้องแก้ไข ติดต่องานบุคลากรเพื่อขอขยายเวลา" />
      <ReadOnlyBanner v-else-if="lockedText" message="ข้อตกลงล็อกแล้ว เพราะผู้ประเมินเริ่มให้คะแนน เพิ่มหลักฐานได้" />
      <p v-else-if="draft.status === 'submitted'" class="flex items-start gap-2 text-sm rounded-md px-4 py-3 mb-4" style="background: var(--info-50); color: var(--info-700)" role="status">
        <IconInfoCircle :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />
        ส่ง PA1 แล้ว ยังแก้ข้อความได้จนกว่าผู้ประเมินคนแรกของรอบ 1 จะเริ่มให้คะแนน ส่วนหลักฐานเพิ่มได้ตลอดปีงบ
      </p>

      <MasterDetail
        :groups="groups"
        :selected-key="selectedKey"
        :progress="{ done: progress.done, total: progress.total, label: 'กรอกแล้ว' }"
        :base-path="`/me/pa/${fiscalYear}`"
        list-title="รายการใน PA1"
        @navigate="navigate"
        @prev="go(-1)"
        @next="go(1)"
      >
        <template #detail="{ item }">
          <BasicInfoEditor v-if="editorKind === 'basic'" :pa="draft" :signer-name="ctx.signerName" :locked-text="lockedText" :readonly="readonly" @update="update" />
          <WorkloadEditor v-else-if="editorKind === 'workload'" :key="item.key" :pa="draft" :category="item.key.replace('workload-', '')" :locked-text="lockedText" :readonly="readonly" @update="update" />
          <IndicatorEditor v-else-if="editorKind === 'indicator' && selectedIndicator" :key="item.key" :indicator="selectedIndicator" :entries="indicatorEntries" :locked-text="lockedText" :readonly="readonly" @update:entries="updateEntries" />
          <ChallengeEditor v-else-if="editorKind === 'challenge'" :challenge="draft.challenge" :standing="draft.standing || ''" :focus="item.key.replace('challenge-', '')" :locked-text="lockedText" :readonly="readonly" @update:challenge="update({ challenge: $event })" />
          <SignedFilesPanel v-else-if="editorKind === 'signed'" :pa="draft" :readonly="readonly" @update="update" />
          <SubmitPanel v-else-if="editorKind === 'submit'" :pa="draft" :missing="missing" :base-path="`/me/pa/${fiscalYear}`" :readonly="readonly" :pending="submitting" @submit="submitPa" />
        </template>
      </MasterDetail>
    </template>
  </div>
</template>
