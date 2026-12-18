<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import PageHeader from '@/components/PageHeader.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import ReadOnlyBanner from '@/components/ReadOnlyBanner.vue'

// ค่าเริ่มต้นกรรมการ (README 6.6): ช่องเดียว คือผู้อำนวยการ = ประธานเริ่มต้น + ผู้เห็นชอบ PA1
const route = useRoute()
const auth = useAuthStore()
const toast = useToast()
const readonly = computed(() => auth.isReadOnly(route))

const state = ref('loading')
const data = ref(null)
const pick = ref('')
const error = ref('')
const saving = ref(false)

async function load() {
  state.value = 'loading'
  try {
    data.value = await api.hr.getCommitteeDefaults()
    pick.value = data.value.directorId || ''
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)

async function save() {
  saving.value = true
  error.value = ''
  try {
    await api.hr.saveCommitteeDefaults({ directorId: pick.value })
    toast.add({ severity: 'success', summary: 'บันทึกค่าเริ่มต้นกรรมการแล้ว', detail: 'มีผลกับรอบที่เปิดและ PA1 ที่ส่งหลังจากนี้', life: 3000 })
    await load()
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="ค่าเริ่มต้นกรรมการ" subtitle="ใช้ตอนเปิดรอบประเมินและในแบบ PA1" />
    <ReadOnlyBanner v-if="readonly" message="แอดมินดูได้อย่างเดียว · งานบุคลากรเป็นผู้แก้" />
    <SkeletonBlock v-if="state === 'loading'" :lines="3" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <section v-else class="card p-4 sm:p-5 max-w-2xl" aria-labelledby="director-title">
      <h2 id="director-title" class="font-semibold">ผู้อำนวยการ</h2>
      <p class="text-sm text-2 mt-1">ใช้เป็นประธานกรรมการเริ่มต้นของครูทุกคนเมื่อเปิดรอบ และเป็นผู้เห็นชอบใน PA1</p>
      <p v-if="readonly" data-test="director-name" class="mt-3 font-medium">{{ data.directorName || 'ยังไม่ได้ตั้ง' }}</p>
      <form v-else class="mt-3 flex flex-wrap items-end gap-3" @submit.prevent="save">
        <label class="field flex-1 min-w-[220px]"><span class="text-sm font-semibold">เลือกผู้อำนวยการ</span>
          <select v-model="pick" data-test="director-select" class="text-input w-full" @change="error = ''">
            <option value="" disabled>เลือกจากผู้ที่เป็นกรรมการได้</option>
            <option v-for="c in data.candidates" :key="c.id" :value="c.id">{{ c.name }}{{ c.type === 'external' ? ` · บุคคลภายนอก (${c.org})` : '' }}</option>
          </select>
        </label>
        <Button type="submit" data-test="save-defaults" label="บันทึก" :loading="saving" :disabled="!pick || pick === data.directorId" />
      </form>
      <p v-if="error" class="text-sm mt-2" style="color: var(--brand-700)" role="alert">{{ error }}</p>
      <p class="text-xs text-2 mt-4">เปลี่ยนแล้วมีผลกับรอบที่เปิดหลังจากนี้ และ PA1 ที่ส่งหลังจากนี้ · กรรมการของรอบที่เปิดอยู่และ PA1 ที่ส่งแล้วไม่เปลี่ยน</p>
    </section>
  </div>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; }
</style>
