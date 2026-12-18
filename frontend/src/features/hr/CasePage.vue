<script setup>
import { typeOfItem } from '@/domain/groups'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconEye } from '@tabler/icons-vue'
import api from '@/api'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { semestersOf } from '@/domain/fiscal'
import { AREA_LABELS, COMPONENT_LABELS } from '@/constants/labels'
import PageHeader from '@/components/PageHeader.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'
import MasterDetail, { neighborKey, resolveItemKey } from '@/components/MasterDetail.vue'
import ScoreItem from '@/features/evaluator/scoring/ScoreItem.vue'
import CaseOverview from './cases/CaseOverview.vue'
import CaseLevels from './cases/CaseLevels.vue'

// ขอบเขต 8.7.5 (2): งานบุคลากรและแอดมินตรวจ PA1 หลักฐาน และคะแนนของครูแต่ละคน (ดูอย่างเดียวทุกบทบาท)
const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()

const state = ref('loading')
const data = ref(null)
const caseId = computed(() => route.params.evaluationId)
const pathOf = (key) => `/hr/cases/${caseId.value}${key ? `/${key}` : ''}`

async function load() {
  state.value = 'loading'
  try {
    data.value = await api.hr.getCase(caseId.value)
    state.value = 'ready'
    syncKey()
  } catch (e) {
    state.value = e.code === 'NOT_FOUND' ? 'not_found' : 'error'
  }
}

const filled = (ind) => {
  if (ind.part === 'challenge') return Boolean(data.value.pa.challenge?.title)
  return data.value.pa.entries.some((e) => e.indicatorId === ind.id && e.tasks && e.outcomes && e.indicatorText)
}
const groups = computed(() => {
  if (!data.value) return []
  const pa = data.value.pa
  const st = (ok) => (ok ? 'done' : 'empty')
  const std = pa.indicators.filter((i) => i.part === 'standard')
  return [
    { key: 'overview', label: 'ภาพรวม', items: [{ key: 'overview', label: 'ภาพรวมและคะแนน', status: 'done', countable: false }] },
    {
      key: 'pa',
      label: 'PA1',
      items: [
        { key: 'workload', label: 'ภาระงานและหลักฐาน', status: st(pa.workload.length), countable: false },
        { key: 'signed', label: 'ไฟล์ PA ที่ลงนามแล้ว', status: st((pa.signedFiles || []).length), countable: false },
      ],
    },
    ...[1, 2, 3].map((area) => ({ key: `area${area}`, label: `องค์ 1 · ${AREA_LABELS[area]}`, items: std.filter((i) => i.area === area).map((i) => ({ key: `ind-${i.code}`, label: `${i.code} ${i.title}`, status: st(filled(i)) })) })),
    { key: 'challenge', label: 'องค์ 1 · ประเด็นท้าทาย', items: pa.indicators.filter((i) => i.part === 'challenge').map((i) => ({ key: `challenge-${i.code}`, label: i.title, status: st(filled(i)) })) },
    { key: 'c2', label: 'องค์ 2', items: [{ key: 'c2', label: COMPONENT_LABELS.c2, status: st((data.value.evaluation.self.c2Tasks || []).length) }] },
    { key: 'c3', label: 'องค์ 3', items: data.value.c3Items.map((c) => ({ key: c.id, label: `ข้อ ${c.order} ${c.text}`, status: st(typeof data.value.evaluation.self.c3?.[c.id]?.level === 'number') })) },
  ]
})

const selectedKey = computed(() => (state.value === 'ready' ? route.params.itemKey || null : null))
const selected = computed(() => {
  const k = selectedKey.value || ''
  const d = data.value
  if (!d) return null
  if (['overview', 'workload', 'signed'].includes(k)) return { kind: k }
  const levelsAt = (pick) => d.evaluators.map((e) => ({ ...e, value: pick(e.levels) }))
  const typeOf = (id) => typeOfItem(d.pa, d.pa.indicators.find((i) => i.id === id))
  const c2Id = d.c2Item?.id
  if (k === 'c2') return { kind: 'c2', type: typeOf(c2Id), self: d.evaluation.self.c2?.[c2Id], rows: levelsAt((l) => l.c2?.[c2Id]) }
  const c3Item = d.c3Items.find((c) => c.id === k)
  if (c3Item) return { kind: 'c3', type: typeOf(c3Item.id), c3Item, self: d.evaluation.self.c3?.[c3Item.id], rows: levelsAt((l) => l.c3?.[c3Item.id]) }
  const [part, code] = k.startsWith('ind-') ? ['standard', k.slice(4)] : ['challenge', k.replace('challenge-', '')]
  const indicator = d.pa.indicators.find((i) => i.part === part && i.code === code)
  if (!indicator) return null
  return { kind: 'c1', type: typeOf(indicator.id), indicator, entries: d.pa.entries.filter((e) => e.indicatorId === indicator.id), self: d.evaluation.self.c1?.[indicator.id], rows: levelsAt((l) => l.c1?.[indicator.id]) }
})

/** ข้อที่ไม่มีอยู่จริงกลับข้อแรก (เหมือนหน้าอื่น) */
function syncKey() {
  if (state.value !== 'ready') return
  const r = resolveItemKey(groups.value, route.params.itemKey || null, isMobile.value)
  if (r.redirect) router.replace(pathOf(r.key))
}
onMounted(load)
watch(() => route.params.itemKey, syncKey)
watch(caseId, (n, o) => { if (n && o && n !== o) load() })

const go = (step) => { const k = neighborKey(groups.value, selectedKey.value, step); if (k) router.push(pathOf(k)) }
const navigate = (key) => router.push(pathOf(key))

const workloadBySemester = computed(() => {
  if (!data.value) return []
  const pa = data.value.pa
  return semestersOf(pa.fiscalYear).map((sem) => ({
    sem,
    rows: pa.workload.filter((r) => r.semester === sem),
    total: Math.round(pa.workload.filter((r) => r.semester === sem).reduce((a, r) => a + (Number(r.hours) || 0), 0) * 10) / 10,
    evidence: pa.workloadEvidence?.[sem] || [],
  }))
})
const workloadTitle = (code) => data.value.pa.indicators.find((i) => i.part === 'workload' && i.code === code)?.title || code
const breadcrumb = computed(() => [{ label: 'รอบประเมินและติดตาม', to: '/hr/rounds' }, { label: data.value?.teacher.name || 'ข้อมูลรายคน' }])
</script>

<template>
  <div>
    <PageHeader :title="data ? `ข้อมูลการประเมิน · ${data.teacher.name}` : 'ข้อมูลการประเมินรายคน'" :subtitle="data ? `ปีงบประมาณ ${data.round.label}` : ''" :breadcrumb="breadcrumb" />
    <p v-if="state === 'ready'" class="flex items-center gap-2 text-sm text-2 mb-4"><IconEye :size="16" aria-hidden="true" />หน้านี้ดูได้อย่างเดียว ใช้ตรวจ PA1 หลักฐาน และคะแนนของทุกคน</p>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <EmptyState v-else-if="state === 'not_found'" title="ไม่พบแบบประเมินนี้" body="ลิงก์อาจไม่ถูกต้อง" action-label="กลับไปหน้าติดตาม" action-to="/hr/rounds" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <MasterDetail v-else :groups="groups" :selected-key="selectedKey" :base-path="pathOf(null)" list-title="รายการที่ตรวจได้" next-label="ข้อถัดไป" last-label="" @navigate="navigate" @prev="go(-1)" @next="go(1)">
      <template #detail="{ item }">
        <CaseOverview v-if="selected?.kind === 'overview'" :data="data" />

        <section v-else-if="selected?.kind === 'workload'" data-test="case-workload" class="flex flex-col gap-4">
          <div v-for="s in workloadBySemester" :key="s.sem" class="card p-5 sm:p-6 flex flex-col gap-3">
            <h2 class="text-lg font-semibold">ภาระงาน ภาคเรียน {{ s.sem }} <span class="text-sm font-normal text-2">· รวม <span class="num">{{ s.total }}</span> ชม./สัปดาห์</span></h2>
            <p v-if="!s.rows.length" class="text-sm text-2">ยังไม่มีรายการ</p>
            <div v-else class="overflow-x-auto">
              <table class="w-full text-sm" style="border-collapse: collapse">
                <caption class="sr-only">ภาระงานภาคเรียน {{ s.sem }}</caption>
                <thead><tr style="background: var(--surface-2)"><th scope="col" class="px-3 py-2 text-left">หมวด</th><th scope="col" class="px-3 py-2 text-left">รายการ</th><th scope="col" class="px-3 py-2 text-left">รายละเอียด</th><th scope="col" class="px-3 py-2 text-right">ชม./สัปดาห์</th></tr></thead>
                <tbody>
                  <tr v-for="r in s.rows" :key="r.id" style="border-top: 1px solid var(--line)">
                    <td class="px-3 py-2">{{ r.categoryCode }} <span class="text-xs text-2">{{ workloadTitle(r.categoryCode) }}</span></td>
                    <td class="px-3 py-2">{{ r.title || '—' }}</td>
                    <td class="px-3 py-2">{{ r.detail || '—' }}</td>
                    <td class="px-3 py-2 text-right num">{{ r.hours ?? '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <EvidenceUploader :model-value="s.evidence" readonly :label="`หลักฐานภาระงาน ภาคเรียน ${s.sem}`" />
          </div>
        </section>

        <section v-else-if="selected?.kind === 'signed'" class="card p-5 sm:p-6">
          <h2 class="text-lg font-semibold mb-3">ไฟล์ PA ที่ลงนามแล้ว</h2>
          <EvidenceUploader :model-value="data.pa.signedFiles || []" readonly label="ไฟล์ที่ลงนามแล้ว" />
        </section>

        <ScoreItem
          v-else-if="selected"
          :key="item.key"
          review
          readonly
          :kind="selected.kind"
          :item-key="item.key"
          :indicator="selected.indicator"
          :entries="selected.entries"
          :challenge="data.pa.challenge"
          :c2-self="{ tasks: data.evaluation.self.c2Tasks || [] }"
          :c3-item="selected.c3Item"
          :c3-self="selected.self"
        >
          <CaseLevels :self="selected.self" :rows="selected.rows" :type="selected.type" />
        </ScoreItem>
      </template>
    </MasterDetail>
  </div>
</template>
