<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import api from '@/api'
import PageHeader from '@/components/PageHeader.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import DepartmentsPanel from './org/DepartmentsPanel.vue'
import LeadershipPanel from './org/LeadershipPanel.vue'
import BackupPanel from './org/BackupPanel.vue'
import AuditPanel from './org/AuditPanel.vue'

const toast = useToast()
const state = ref('loading')
const org = ref(null)
const deptError = ref('')
const leadError = ref('')
const auditKey = ref(0)

async function load() {
  try {
    org.value = await api.admin.getOrg()
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)
async function refresh() { await load(); auditKey.value += 1 }

async function saveDept(dept) {
  deptError.value = ''
  try { await api.admin.saveDepartment(dept); toast.add({ severity: 'success', summary: 'บันทึกแผนกแล้ว', life: 2000 }) } catch (e) { deptError.value = e.message }
  await refresh()
}
async function saveLeader(position, userId) {
  leadError.value = ''
  try { await api.admin.saveLeadership(position, userId); toast.add({ severity: 'success', summary: 'บันทึกผู้บริหารแล้ว', life: 2000 }) } catch (e) { leadError.value = e.message }
  await refresh()
}
const people = computed(() => org.value?.candidates || [])
</script>

<template>
  <div>
    <PageHeader title="แผนก ผู้บริหาร และระบบ" />
    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <div v-else class="grid gap-6 grid-cols-[minmax(0,1fr)]">
      <DepartmentsPanel :departments="org.departments" :unassigned="org.unassignedTeachers" :error="deptError" @save="saveDept" />
      <div class="grid gap-6 lg:grid-cols-2">
        <LeadershipPanel :leadership="org.leadership" :candidates="org.candidates" :error="leadError" @save="saveLeader" />
        <BackupPanel :backup="org.backup" @changed="refresh" />
      </div>
      <AuditPanel :refresh-key="auditKey" :people="people" />
    </div>
  </div>
</template>
