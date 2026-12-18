<script setup>
import { computed } from 'vue'
import Button from 'primevue/button'
import { IconPencil } from '@tabler/icons-vue'
import { GROUP_TYPE_LABELS, groupTotal } from '@/domain/groups'

// หมวดของวิทยฐานะ (ชื่อ ชนิด คะแนนเต็ม จำนวนข้อ) · ทุกหมวดรวมกันต้องได้ 100
const props = defineProps({
  groups: { type: Array, required: true },
  readonly: { type: Boolean, default: false },
})
defineEmits(['edit'])
const total = computed(() => Math.round(groupTotal(props.groups) * 100) / 100)
const ok = computed(() => Math.abs(total.value - 100) <= 0.005)
</script>

<template>
  <section data-test="groups-card" class="card p-4 sm:p-5 mb-5" aria-labelledby="groups-title">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="groups-title" class="font-semibold">หมวดคะแนนของวิทยฐานะนี้</h2>
        <p class="text-xs text-2 mt-0.5">คะแนนหมวด = ผลรวม (ระดับ ÷ ระดับเต็ม × น้ำหนัก) ÷ น้ำหนักรวม × คะแนนเต็ม</p>
      </div>
      <div class="flex items-center gap-2">
        <span data-test="groups-total" class="pill num" :class="ok ? 'ok' : 'bad'">รวม {{ total }} / 100</span>
        <Button v-if="!readonly" data-test="edit-groups" label="แก้หมวด" size="small" severity="secondary" outlined @click="$emit('edit')"><template #icon><IconPencil :size="16" aria-hidden="true" /></template></Button>
      </div>
    </div>
    <ul class="list mt-3">
      <li v-for="g in groups" :key="g.id" :data-test="`group-row-${g.kind}`" class="row">
        <span class="comp">องค์ {{ g.component }}</span>
        <span class="name">{{ g.name }}</span>
        <span class="text-sm text-2">{{ GROUP_TYPE_LABELS[g.type] }}</span>
        <span class="num text-sm">เต็ม {{ g.fullScore }}</span>
        <span class="num text-sm text-2">{{ g.itemCount ?? 0 }} ข้อ</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; }
.row { display: grid; grid-template-columns: 56px minmax(0, 1fr) 96px 64px 52px; gap: 8px; align-items: center; padding: 8px 0; border-top: 1px solid var(--line); }
.comp { font-size: var(--fs-12); color: var(--text-2); }
.name { min-width: 0; }
.pill { font-size: var(--fs-12); padding: 3px 10px; border-radius: 999px; }
.pill.ok { background: var(--success-50); color: var(--success-700); }
.pill.bad { background: var(--brand-50); color: var(--brand-700); }
@media (max-width: 560px) {
  .row { grid-template-columns: 1fr auto; }
  .comp { grid-column: 1 / -1; }
  .name { grid-column: 1 / -1; font-weight: 500; }
}
</style>
