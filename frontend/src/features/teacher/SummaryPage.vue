<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Select from 'primevue/select'
import { IconDownload, IconMessage, IconInfoCircle } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { CAPACITY_LABELS } from '@/constants/labels'
import { formatScore } from '@/utils/format'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import ResultTable from './summary/ResultTable.vue'
import PdfOptions from './summary/PdfOptions.vue'
import PdfPreview from '@/components/PdfPreview.vue'
import SharePanel from './summary/SharePanel.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()

const state = ref('loading')
const errorMessage = ref('')
const data = ref(null)
const shareBusy = ref(false)
const pdf = ref({ docType: 'pa', components: ['c1', 'c2', 'c3'], coverDate: new Date().toISOString().slice(0, 10), attachEvidence: true, signaturePage: true })

async function load() {
  state.value = 'loading'
  try {
    data.value = await api.teacher.getSummary(auth.user.id, route.query.round || undefined)
    state.value = 'ready'
  } catch (e) {
    errorMessage.value = e.message
    state.value = e.code === 'NOT_FOUND' ? 'not_found' : 'error'
  }
}
onMounted(load)
watch(() => route.query.round, (n, o) => { if (n !== o) load() })

const roundModel = computed({
  get: () => data.value?.roundId,
  set: (id) => router.replace({ query: { ...route.query, round: id } }),
})

async function updateShare(patch) {
  shareBusy.value = true
  try {
    data.value.share = await api.teacher.updateShare(auth.user.id, data.value.roundId, patch)
    toast.add({ severity: 'success', summary: 'บันทึกการแชร์แล้ว', life: 2000 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'บันทึกไม่สำเร็จ', detail: e.message, life: 5000 })
  } finally {
    shareBusy.value = false
  }
}

async function regenerate() {
  shareBusy.value = true
  try {
    data.value.share = await api.teacher.regenerateShare(auth.user.id, data.value.roundId)
    toast.add({ severity: 'success', summary: 'สร้างลิงก์ใหม่แล้ว', detail: 'ลิงก์เดิมใช้ไม่ได้แล้ว', life: 3000 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'สร้างลิงก์ไม่สำเร็จ', detail: e.message, life: 5000 })
  } finally {
    shareBusy.value = false
  }
}

function downloadPdf() {
  toast.add({ severity: 'info', summary: 'ดาวน์โหลด PDF', detail: 'ต้องเชื่อมต่อ backend ก่อน จึงจะสร้างไฟล์ PDF จริงได้', life: 5000 })
}
const breadcrumb = [{ label: 'รอบประเมินของฉัน', to: '/me/rounds' }, { label: 'บทสรุป' }]
</script>

<template>
  <div>
    <PageHeader title="บทสรุป PDF และการแชร์" :breadcrumb="breadcrumb">
      <template v-if="data" #actions>
        <label for="round-select" class="sr-only">เลือกปีงบและรอบ</label>
        <Select v-model="roundModel" input-id="round-select" :options="data.rounds" option-label="label" option-value="id" class="min-w-44" />
      </template>
    </PageHeader>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <EmptyState v-else-if="state === 'not_found'" :title="errorMessage" action-label="กลับหน้าแรก" action-to="/me/rounds" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />

    <div v-else class="grid gap-6 grid-cols-[minmax(0,1fr)]">
      <section aria-labelledby="result-title" data-aos="fade-up">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 id="result-title" class="text-lg font-semibold">ผลการประเมิน ปีงบประมาณ {{ data.roundLabel }}</h2>
          <div v-if="data.grade" data-test="final-grade" class="flex items-center gap-2">
            <span class="text-sm text-2">ผลรวม</span>
            <span class="num text-2xl font-semibold" style="color: var(--brand-700)">{{ formatScore(data.evaluators.average.total) }}</span>
            <StatusBadge kind="grade" :value="data.grade.key" />
          </div>
        </div>
        <p v-if="!data.evaluators" class="flex items-start gap-2 text-sm rounded-md px-4 py-3 mb-3" style="background: var(--info-50); color: var(--info-700)" role="status">
          <IconInfoCircle :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />ผลจะแสดงเมื่อผู้ประเมินยืนยันครบ
        </p>
        <ResultTable :self="data.self" :evaluators="data.evaluators" />

        <div v-if="data.evaluators" data-test="comments" class="mt-4">
          <h3 class="font-semibold mb-2">ความเห็นผู้ประเมิน</h3>
          <ul v-if="data.comments.length" class="m-0 p-0 list-none card">
            <li v-for="c in data.comments" :key="c.evaluatorIndex" class="comment">
              <IconMessage :size="18" class="shrink-0 mt-0.5 text-3" aria-hidden="true" />
              <div>
                <p class="text-sm font-semibold">ผู้ประเมินคนที่ {{ c.evaluatorIndex }} <span class="font-normal text-2">· {{ c.evaluatorName }} ({{ CAPACITY_LABELS[c.capacity] }})</span></p>
                <p>{{ c.text }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="card p-4 text-sm text-2">ไม่มีความเห็นเพิ่มเติม</p>
          <div v-if="data.itemComments.length" data-test="item-comments" class="mt-4">
            <h3 class="font-semibold mb-2">ความเห็นรายข้อ</h3>
            <ul class="m-0 p-0 list-none card">
              <li v-for="(c, i) in data.itemComments" :key="i" class="comment">
                <IconMessage :size="18" class="shrink-0 mt-0.5 text-3" aria-hidden="true" />
                <div>
                  <p class="text-sm font-semibold">{{ c.itemLabel }}</p>
                  <p class="text-xs text-2">ผู้ประเมินคนที่ {{ c.evaluatorIndex }} · {{ c.evaluatorName }} ({{ CAPACITY_LABELS[c.capacity] }})</p>
                  <p class="mt-1">{{ c.text }}</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section class="card p-5 sm:p-6" aria-labelledby="pdf-title" data-aos="fade-up" data-aos-delay="60">
        <h2 id="pdf-title" class="text-lg font-semibold mb-4">เอกสาร PDF</h2>
        <div class="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div class="flex flex-col gap-4">
            <PdfOptions v-model="pdf" />
            <button type="button" data-test="download-pdf" class="primary-btn" @click="downloadPdf"><IconDownload :size="18" aria-hidden="true" />ดาวน์โหลด PDF</button>
          </div>
          <PdfPreview :options="pdf" :outline="data.paOutline" />
        </div>
      </section>

      <section class="card p-5 sm:p-6" aria-labelledby="share-title" data-aos="fade-up" data-aos-delay="120">
        <h2 id="share-title" class="text-lg font-semibold mb-4">การแชร์</h2>
        <SharePanel :share="data.share" :busy="shareBusy" @update="updateShare" @regenerate="regenerate" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.comment { display: flex; gap: 10px; padding: 12px 16px; }
.comment + .comment { border-top: 1px solid var(--line); }
.primary-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 18px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; font-weight: 500; }
.primary-btn:hover { background: var(--brand-700); }
</style>
