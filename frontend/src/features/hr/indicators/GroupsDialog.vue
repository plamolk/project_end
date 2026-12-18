<script setup>
import { computed, ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { GROUP_TYPES, GROUP_TYPE_LABELS, groupTotal, groupsProblem } from '@/domain/groups'

// แก้ชื่อ ชนิด และคะแนนเต็มของทุกหมวดพร้อมกัน · บันทึกได้เมื่อรวม = 100
const props = defineProps({
  visible: { type: Boolean, default: false },
  groups: { type: Array, default: () => [] },
  error: { type: String, default: '' },
  pending: { type: Boolean, default: false },
})
const emit = defineEmits(['update:visible', 'save'])
const draft = ref([])
const localError = ref('')
watch(() => [props.visible, props.groups], () => {
  if (props.visible) draft.value = props.groups.map((g) => ({ ...g }))
  localError.value = ''
}, { immediate: true })

const total = computed(() => Math.round(groupTotal(draft.value) * 100) / 100)
const message = computed(() => localError.value || props.error)

function save() {
  const list = draft.value.map((g) => ({ ...g, fullScore: g.fullScore === '' ? NaN : Number(g.fullScore) }))
  localError.value = groupsProblem(list) || ''
  if (localError.value) return
  emit('save', list)
}
</script>

<template>
  <Dialog :visible="visible" modal header="แก้หมวดคะแนน" :style="{ width: 'min(640px, 96vw)' }" @update:visible="emit('update:visible', $event)">
    <form data-test="groups-dialog" class="flex flex-col gap-3" novalidate @submit.prevent="save">
      <p class="text-sm text-2">มีผลกับ PA1 ที่เริ่มหลังจากนี้เท่านั้น PA1 ที่เริ่มแล้วใช้หมวด ณ วันเริ่ม</p>
      <div data-test="groups-head" class="grp head" aria-hidden="true">
        <span>องค์</span><span>ชื่อหมวด</span><span>ชนิด</span><span>คะแนนเต็ม</span>
      </div>
      <div v-for="g in draft" :key="g.id" class="grp">
        <span class="text-xs text-2">องค์ {{ g.component }}</span>
        <label class="field"><span class="sr-only">ชื่อหมวด องค์ {{ g.component }}</span>
          <input v-model="g.name" :data-test="`group-name-${g.kind}`" type="text" class="text-input" @input="localError = ''" />
        </label>
        <label class="field"><span class="cap">ชนิด<span class="sr-only">ของหมวด {{ g.name }}</span></span>
          <select v-model="g.type" :data-test="`group-type-${g.kind}`" class="text-input" @change="localError = ''">
            <option v-for="t in GROUP_TYPES" :key="t" :value="t">{{ GROUP_TYPE_LABELS[t] }}</option>
          </select>
        </label>
        <label class="field"><span class="cap">คะแนนเต็ม<span class="sr-only">ของหมวด {{ g.name }}</span></span>
          <input v-model="g.fullScore" :data-test="`group-full-${g.kind}`" type="number" min="0" step="0.5" inputmode="decimal" class="text-input num" @input="localError = ''" />
        </label>
      </div>
      <p data-test="groups-live-total" class="text-sm num" :style="{ color: Math.abs(total - 100) <= 0.005 ? 'var(--success-700)' : 'var(--brand-700)' }">รวม {{ total }} / 100</p>
      <p v-if="message" data-test="groups-error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ message }}</p>
      <div class="flex justify-end gap-2">
        <Button type="button" label="ยกเลิก" text severity="secondary" @click="emit('update:visible', false)" />
        <Button type="submit" data-test="groups-save" label="บันทึกหมวด" :loading="pending" />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.grp { display: grid; grid-template-columns: 52px minmax(0, 1fr) 130px 88px; gap: 8px; align-items: center; }
.head { font-size: var(--fs-12); color: var(--text-2); }
/* ป้ายช่องแสดงบนจอแคบ (จอกว้างใช้แถวหัวตาราง) แต่ยังอ่านได้ด้วยโปรแกรมอ่านหน้าจอเสมอ */
.cap { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.text-input { min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
@media (max-width: 560px) {
  .head { display: none; }
  .cap { position: static; width: auto; height: auto; overflow: visible; clip: auto; display: block; font-size: var(--fs-12); color: var(--text-2); margin-bottom: 2px; }
  .grp { grid-template-columns: 1fr 1fr; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
  .grp > span { grid-column: 1 / -1; }
  .grp > label:first-of-type { grid-column: 1 / -1; }
}
</style>
