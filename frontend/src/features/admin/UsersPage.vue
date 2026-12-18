<script setup>
import { onMounted, ref, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import { IconPlus, IconFileImport, IconPencil, IconSearch } from '@tabler/icons-vue'
import api from '@/api'
import { ROLE_LABELS, STANDING_SHORT, POSITION_LABELS, USER_TYPE_LABELS, STATUS_LABELS } from '@/constants/labels'
import PageHeader from '@/components/PageHeader.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ResponsiveTable from '@/components/ResponsiveTable.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import UserDrawer from './users/UserDrawer.vue'
import ImportDialog from './users/ImportDialog.vue'

const toast = useToast()
const state = ref('loading')
const data = ref({ total: 0, rows: [] })
const departments = ref([])
const filters = ref({ q: '', type: '', departmentId: '', role: '', status: '' })
const drawerOpen = ref(false)
const editing = ref(null)
const drawerError = ref('')
const saving = ref(false)
const importOpen = ref(false)

let seq = 0
async function load() {
  const mine = ++seq
  try {
    const res = await api.admin.listUsers(filters.value)
    if (mine !== seq) return // ผลของคำค้นเก่ามาช้ากว่า ไม่ใช้
    data.value = res
    if (!departments.value.length) departments.value = (await api.hr.getSummary()).departments
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)
watch(filters, load, { deep: true })

const rows = () => data.value.rows
function edit(row) { editing.value = row; drawerError.value = ''; drawerOpen.value = true }
function addNew() { editing.value = { type: 'internal', name: '', email: '', roles: [], departmentId: '', standing: '' }; drawerError.value = ''; drawerOpen.value = true }

async function run(fn, done) {
  saving.value = true
  drawerError.value = ''
  try {
    const saved = await fn()
    toast.add({ severity: 'success', summary: done, life: 2500 })
    await load()
    const fresh = data.value.rows.find((r) => r.id === saved.id)
    if (fresh) editing.value = fresh
    return true
  } catch (e) {
    drawerError.value = e.message
    return false
  } finally {
    saving.value = false
  }
}
async function save(form) { if (await run(() => api.admin.saveUser(form), 'บันทึกผู้ใช้แล้ว')) drawerOpen.value = false }
const disable = (form) => run(() => api.admin.disableUser(form.id), 'ปิดบัญชีแล้ว')
const enable = (form) => run(() => api.admin.enableUser(form.id), 'เปิดบัญชีแล้ว')
async function imported(n) { toast.add({ severity: 'success', summary: `นำเข้า ${n} รายการแล้ว`, life: 3000 }); await load() }

const columns = [
  { key: 'name', label: 'ชื่อ / อีเมลเข้าระบบ', primary: true },
  { key: 'dept', label: 'แผนก / วิทยฐานะ' },
  { key: 'roles', label: 'บทบาท' },
  { key: 'status', label: 'สถานะบัญชี' },
  { key: 'edit', label: 'แก้ไข' },
]
</script>

<template>
  <div>
    <PageHeader title="ผู้ใช้และบทบาท">
      <template #actions>
        <Button data-test="import-users" label="นำเข้าจาก Excel" severity="secondary" outlined @click="importOpen = true"><template #icon><IconFileImport :size="18" aria-hidden="true" /></template></Button>
        <Button data-test="add-user" label="เพิ่มผู้ใช้" @click="addNew"><template #icon><IconPlus :size="18" aria-hidden="true" /></template></Button>
      </template>
    </PageHeader>

    <div class="filters mb-4">
      <label class="field grow"><span>ค้นหา</span>
        <span class="relative block">
          <IconSearch :size="18" class="absolute left-3 top-1/2 -translate-y-1/2 text-3" aria-hidden="true" />
          <input v-model="filters.q" data-test="user-search" type="search" class="text-input pl-9" placeholder="ชื่อหรืออีเมล" />
        </span>
      </label>
      <label class="field"><span>ประเภท</span><select v-model="filters.type" class="text-input"><option value="">ทั้งหมด</option><option v-for="(l, k) in USER_TYPE_LABELS" :key="k" :value="k">{{ l }}</option></select></label>
      <label class="field"><span>แผนก</span><select v-model="filters.departmentId" class="text-input"><option value="">ทั้งหมด</option><option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option></select></label>
      <label class="field"><span>บทบาท</span><select v-model="filters.role" class="text-input"><option value="">ทั้งหมด</option><option v-for="(l, k) in ROLE_LABELS" :key="k" :value="k">{{ l }}</option></select></label>
      <label class="field"><span>สถานะบัญชี</span><select v-model="filters.status" class="text-input"><option value="">ทั้งหมด</option><option v-for="(l, k) in STATUS_LABELS.account" :key="k" :value="k">{{ l }}</option></select></label>
    </div>
    <p data-test="user-total" class="text-sm text-2 mb-3">แสดง {{ data.rows.length }} จากทั้งหมด {{ data.total }} บัญชี</p>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <div v-else data-test="user-table">
      <ResponsiveTable :columns="columns" :rows="rows()" caption="รายชื่อผู้ใช้" empty-text="ไม่พบผู้ใช้ตามเงื่อนไข">
        <template #cell-name="{ row }">
          <span class="block font-medium">{{ row.name }}</span>
          <span class="block text-xs text-2 break-all">{{ row.email }}</span>
          <span v-if="row.type === 'external'" class="block text-xs text-2">ภายนอก · {{ row.org }}</span>
        </template>
        <template #cell-dept="{ row }">
          <span class="block">{{ row.departmentName || '—' }}</span>
          <span class="block text-xs text-2">{{ STANDING_SHORT[row.standing] || '' }}{{ row.positions.length ? ` · ${row.positions.map((p) => POSITION_LABELS[p]).join(', ')}` : '' }}</span>
        </template>
        <template #cell-roles="{ row }"><span class="flex flex-wrap gap-1"><span v-for="r in row.roles" :key="r" class="badge">{{ ROLE_LABELS[r] }}</span></span></template>
        <template #cell-status="{ row }"><StatusBadge kind="account" :value="row.status" /></template>
        <template #cell-edit="{ row }"><button type="button" data-test="edit-user" class="sbtn" :aria-label="`แก้ไข ${row.name}`" @click="edit(row)"><IconPencil :size="16" aria-hidden="true" />แก้ไข</button></template>
      </ResponsiveTable>
    </div>

    <UserDrawer v-model:visible="drawerOpen" :user="editing" :departments="departments" :error="drawerError" :pending="saving" @save="save" @disable="disable" @enable="enable" />
    <ImportDialog v-model:visible="importOpen" @imported="imported" />
  </div>
</template>

<style scoped>
.filters { display: grid; grid-template-columns: minmax(0, 2fr) repeat(4, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 1023px) { .filters { grid-template-columns: repeat(2, minmax(0, 1fr)); } .filters .grow { grid-column: 1 / -1; } }
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); min-width: 0; }
.field > span:first-child { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.badge { font-size: var(--fs-12); padding: 2px 8px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--line); white-space: nowrap; }
.sbtn { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; font-size: var(--fs-14); }
</style>
