<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { IconPlus, IconCopy, IconPencil, IconListDetails } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { STANDING_LABELS, STANDING_SHORT, STANDING_ORDER, AREA_LABELS } from '@/constants/labels'
import PageHeader from '@/components/PageHeader.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import IndicatorDrawer from './indicators/IndicatorDrawer.vue'
import GroupsCard from './indicators/GroupsCard.vue'
import GroupsDialog from './indicators/GroupsDialog.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const readonly = computed(() => auth.isReadOnly(route))

const tab = computed(() => (STANDING_ORDER.includes(route.query.tab) ? route.query.tab : 'none'))
const counts = ref({})
const list = ref([])
const state = ref('loading')
const drawerOpen = ref(false)
const editing = ref(null)
const drawerError = ref('')
const saving = ref(false)
const copyOpen = ref(false)
const copySource = ref('')
const copyError = ref('')
const groups = ref([])
const groupsOpen = ref(false)
const groupsError = ref('')
const groupsSaving = ref(false)

async function load() {
  state.value = 'loading'
  try {
    counts.value = await api.hr.indicatorCounts()
    const [items, gs] = await Promise.all([api.hr.listIndicators(tab.value), api.hr.listGroups(tab.value)])
    list.value = items
    groups.value = gs
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)
watch(tab, load)

const PART_LABELS = { workload: 'ภาระงาน (ไม่นับคะแนน)', challenge: 'ประเด็นท้าทาย', assigned: 'งานที่ได้รับมอบหมาย', conduct: 'วินัย คุณธรรม' }
const groupName = (id) => groups.value.find((g) => g.id === id)?.name || '—'
const rows = computed(() => list.value.map((i) => ({
  ...i,
  section: i.part === 'standard' ? AREA_LABELS[i.area] : PART_LABELS[i.part],
  group: i.groupId ? groupName(i.groupId) : 'ไม่นับคะแนน',
  weightText: i.groupId ? String(i.weight) : '—',
})))
const columns = computed(() => [
  { key: 'section', label: 'ส่วน / ด้าน' },
  { key: 'code', label: 'ข้อ' },
  { key: 'title', label: 'ชื่อ', primary: true },
  { key: 'group', label: 'หมวด' },
  { key: 'weightText', label: 'น้ำหนัก', align: 'right' },
  { key: 'usedCount', label: 'ใช้แล้ว', align: 'right' },
  ...(readonly.value ? [] : [{ key: 'edit', label: 'แก้ไข' }]),
])
const sources = computed(() => STANDING_ORDER.filter((s) => s !== tab.value && counts.value[s] > 0))

function edit(row) {
  editing.value = row
  drawerError.value = ''
  drawerOpen.value = true
}
function addNew() {
  editing.value = { standing: tab.value, part: 'standard', area: 1, code: '', title: '', description: '', suggestions: [], weight: 1, evidenceRequired: false, usedCount: 0 }
  drawerError.value = ''
  drawerOpen.value = true
}
async function save(form) {
  saving.value = true
  drawerError.value = ''
  try {
    await api.hr.saveIndicator(form)
    drawerOpen.value = false
    toast.add({ severity: 'success', summary: 'บันทึกตัวชี้วัดแล้ว', life: 2000 })
    await load()
  } catch (e) {
    drawerError.value = e.message
  } finally {
    saving.value = false
  }
}
async function remove(form) {
  drawerError.value = ''
  try {
    await api.hr.deleteIndicator(form.id)
    drawerOpen.value = false
    toast.add({ severity: 'success', summary: 'ลบตัวชี้วัดแล้ว', life: 2000 })
    await load()
  } catch (e) {
    drawerError.value = e.message
  }
}
function startCopy() {
  copySource.value = sources.value[0] || ''
  copyError.value = ''
  copyOpen.value = true
}
async function doCopy() {
  try {
    await api.hr.copyIndicatorSet(copySource.value, tab.value)
    copyOpen.value = false
    toast.add({ severity: 'success', summary: 'คัดลอกชุดตัวชี้วัดแล้ว', detail: `จาก ${STANDING_LABELS[copySource.value]}`, life: 3000 })
    await load()
  } catch (e) {
    copyError.value = e.message
  }
}
function openGroups() {
  groupsError.value = ''
  groupsOpen.value = true
}
async function saveGroups(list) {
  groupsSaving.value = true
  groupsError.value = ''
  try {
    await api.hr.saveGroups(tab.value, list)
    groupsOpen.value = false
    toast.add({ severity: 'success', summary: 'บันทึกหมวดคะแนนแล้ว', detail: 'มีผลกับ PA1 ที่เริ่มหลังจากนี้', life: 3000 })
    await load()
  } catch (e) {
    groupsError.value = e.message
  } finally {
    groupsSaving.value = false
  }
}
const setTab = (t) => router.replace({ query: { tab: t } })
</script>

<template>
  <div>
    <PageHeader title="คลังตัวชี้วัดตามวิทยฐานะ" subtitle="หมวดคะแนน น้ำหนัก และรายการประเมินขององค์ 1–3 แยกตามวิทยฐานะ" />
    <ReadOnlyBanner v-if="readonly" message="แอดมินดูได้อย่างเดียว · งานบุคลากรเป็นผู้แก้" />

    <nav class="tabs mb-5" aria-label="วิทยฐานะ">
      <button v-for="s in STANDING_ORDER" :key="s" type="button" :data-test="`tab-${s}`" class="tab" :class="{ on: tab === s }" :aria-current="tab === s ? 'page' : undefined" @click="setTab(s)">
        {{ STANDING_SHORT[s] }} <span class="num count">{{ counts[s] ?? '–' }}</span>
      </button>
    </nav>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <div v-else-if="!list.length" class="card p-8 text-center">
      <IconListDetails :size="36" class="mx-auto text-3" aria-hidden="true" />
      <p class="text-lg font-semibold mt-3">ยังไม่มีชุดตัวชี้วัดของวิทยฐานะนี้</p>
      <p class="text-sm text-2 mt-1">{{ STANDING_LABELS[tab] }} · คัดลอกจากวิทยฐานะอื่นแล้วแก้ หรือเพิ่มทีละข้อ</p>
      <div v-if="!readonly" class="flex flex-wrap justify-center gap-2 mt-5">
        <Button data-test="copy-set" label="คัดลอกชุดจากวิทยฐานะอื่น" @click="startCopy"><template #icon><IconCopy :size="18" aria-hidden="true" /></template></Button>
        <Button label="เพิ่มตัวชี้วัด" severity="secondary" outlined @click="addNew"><template #icon><IconPlus :size="18" aria-hidden="true" /></template></Button>
      </div>
    </div>
    <template v-else>
      <GroupsCard :groups="groups" :readonly="readonly" @edit="openGroups" />
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <p class="text-sm text-2">{{ STANDING_LABELS[tab] }} · {{ list.length }} รายการ</p>
        <Button v-if="!readonly" label="เพิ่มตัวชี้วัด" severity="secondary" outlined @click="addNew"><template #icon><IconPlus :size="18" aria-hidden="true" /></template></Button>
      </div>
      <div data-test="indicator-table">
        <ResponsiveTable :columns="columns" :rows="rows" caption="ตัวชี้วัดของวิทยฐานะที่เลือก">
          <template #cell-usedCount="{ row }">{{ row.usedCount }} คน</template>
          <template #cell-title="{ row }">
            <span>{{ row.title }}</span>
            <span v-if="row.evidenceRequired" class="block text-xs" style="color: var(--warning-700)">ต้องมีหลักฐานก่อนส่ง</span>
          </template>
          <template #cell-edit="{ row }">
            <button type="button" data-test="edit-indicator" class="sbtn" :aria-label="`แก้ไขข้อ ${row.code}`" @click="edit(row)"><IconPencil :size="16" aria-hidden="true" />แก้ไข</button>
          </template>
        </ResponsiveTable>
      </div>
    </template>

    <GroupsDialog v-if="!readonly" v-model:visible="groupsOpen" :groups="groups" :error="groupsError" :pending="groupsSaving" @save="saveGroups" />
    <IndicatorDrawer v-if="!readonly" v-model:visible="drawerOpen" :indicator="editing" :error="drawerError" :pending="saving" @save="save" @delete="remove" />
    <Dialog v-model:visible="copyOpen" modal header="คัดลอกชุดตัวชี้วัด" :style="{ width: 'min(440px, 95vw)' }">
      <div class="flex flex-col gap-3">
        <label class="flex flex-col gap-1 text-sm"><span class="font-semibold">คัดลอกจาก</span>
          <select v-model="copySource" data-test="copy-source" class="text-input">
            <option v-for="s in sources" :key="s" :value="s">{{ STANDING_LABELS[s] }} ({{ counts[s] }} รายการ)</option>
          </select>
        </label>
        <p class="text-sm text-2">ไปยัง {{ STANDING_LABELS[tab] }} · คัดลอกหมวดคะแนนไปด้วย · แก้ได้หลังคัดลอก</p>
        <p v-if="copyError" class="text-sm" style="color: var(--brand-700)" role="alert">{{ copyError }}</p>
        <div class="flex justify-end gap-2"><Button label="ยกเลิก" text severity="secondary" @click="copyOpen = false" /><Button data-test="copy-confirm" label="คัดลอก" :disabled="!copySource" @click="doCopy" /></div>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--line); overflow-x: auto; }
.tab { display: inline-flex; align-items: center; gap: 6px; min-height: 48px; padding: 0 14px; color: var(--text-2); border-bottom: 3px solid transparent; margin-bottom: -1px; white-space: nowrap; }
.tab:hover { color: var(--ink); }
.tab.on { color: var(--brand-700); border-bottom-color: var(--brand-600); font-weight: 600; }
.count { font-size: var(--fs-12); padding: 0 6px; border-radius: 999px; background: var(--surface-2); color: var(--text-2); }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
.sbtn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); }
</style>
