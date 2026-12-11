<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import api from '@/api'
import { COMPONENT_LABELS } from '@/constants/labels'
import SkeletonBlock from '@/components/SkeletonBlock.vue'

defineProps({ readonly: { type: Boolean, default: false } })
const toast = useToast()
const items = ref(null)
const criteria = ref([])
const drafts = ref({})
const errors = ref({})

onMounted(async () => {
  const [list, c2] = await Promise.all([api.hr.listC3Items(), api.hr.getC2Criteria()])
  items.value = list
  criteria.value = c2
  drafts.value = Object.fromEntries(list.map((i) => [i.id, i.isPlaceholder ? '' : i.text]))
})

async function save(item) {
  errors.value = { ...errors.value, [item.id]: '' }
  try {
    const saved = await api.hr.saveC3Item({ id: item.id, text: drafts.value[item.id] })
    items.value = items.value.map((i) => (i.id === saved.id ? saved : i))
    toast.add({ severity: 'success', summary: `บันทึกข้อ ${item.order} แล้ว`, life: 2000 })
  } catch (e) {
    errors.value = { ...errors.value, [item.id]: e.message }
  }
}
</script>

<template>
  <div class="grid gap-6">
    <section class="card p-5 sm:p-6">
      <h2 class="text-lg font-semibold">องค์ 2 · {{ COMPONENT_LABELS.c2 }}</h2>
      <p class="text-sm text-2 mt-1">เกณฑ์ระดับตาม ว 23/2564 (แสดงอย่างเดียว) · คะแนน = ระดับ × 2</p>
      <ol class="m-0 mt-3 pl-6 flex flex-col gap-1">
        <li v-for="(c, i) in criteria" :key="i">ระดับ {{ i + 1 }}: {{ c }} <span class="text-2 text-sm">({{ (i + 1) * 2 }} คะแนน)</span></li>
      </ol>
    </section>
    <section class="card p-5 sm:p-6">
      <h2 class="text-lg font-semibold">องค์ 3 · {{ COMPONENT_LABELS.c3 }}</h2>
      <p class="text-sm text-2 mt-1">10 ข้อ ระดับ 1–4 · ผลรวม ÷ 4 = เต็ม 10 · ข้อ 2–10 เป็นข้อความแทนจนกว่าจะได้รายการจากแบบฟอร์มจริง (Q7)</p>
      <SkeletonBlock v-if="!items" :lines="5" />
      <ul v-else class="m-0 mt-4 p-0 list-none flex flex-col gap-3">
        <li v-for="item in items" :key="item.id" :data-test="`c3-row-${item.order}`" class="c3">
          <p class="text-sm font-semibold">ข้อ {{ item.order }} <span v-if="item.isPlaceholder" class="tag">รอรายการจากแบบฟอร์มจริง</span></p>
          <template v-if="readonly">
            <p>{{ item.isPlaceholder ? `[ข้อ ${item.order} · รอรายการจากแบบฟอร์มจริง]` : item.text }}</p>
          </template>
          <template v-else>
            <label :for="`c3-text-${item.id}`" class="sr-only">ข้อความข้อ {{ item.order }}</label>
            <textarea :id="`c3-text-${item.id}`" v-model="drafts[item.id]" data-test="c3-text" rows="2" class="text-input py-2" :placeholder="`[ข้อ ${item.order} · รอรายการจากแบบฟอร์มจริง]`" />
            <div class="flex items-center gap-3">
              <button type="button" data-test="c3-save" class="btn" :disabled="(drafts[item.id] || '').trim() === (item.isPlaceholder ? '' : item.text)" @click="save(item)">บันทึก</button>
              <span v-if="errors[item.id]" class="text-sm" style="color: var(--brand-700)" role="alert">{{ errors[item.id] }}</span>
            </div>
          </template>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.c3 { display: flex; flex-direction: column; gap: 6px; padding: 12px; border: 1px solid var(--line); border-radius: var(--radius-control); }
.tag { display: inline-block; margin-left: 6px; font-size: var(--fs-12); font-weight: 500; padding: 0 8px; border-radius: 999px; background: var(--warning-50); color: var(--warning-700); }
.text-input { width: 100%; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; }
.btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: var(--radius-control); background: var(--brand-600); color: #fff; font-size: var(--fs-14); }
.btn:disabled { opacity: 0.45; }
</style>
