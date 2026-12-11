<script setup>
const props = defineProps({ modelValue: { type: Object, required: true } })
const emit = defineEmits(['update:modelValue'])
const set = (patch) => emit('update:modelValue', { ...props.modelValue, ...patch })
function toggleComponent(key, on) {
  const list = new Set(props.modelValue.components)
  on ? list.add(key) : list.delete(key)
  set({ components: ['c1', 'c2', 'c3'].filter((k) => list.has(k)) })
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <fieldset class="border-0 p-0 m-0">
      <legend class="font-semibold text-sm mb-2">ชนิดเอกสาร</legend>
      <div class="flex flex-wrap gap-2">
        <label v-for="o in [{ v: 'pa', l: 'เล่ม PA ฉบับเต็ม' }, { v: 'salary', l: 'แบบประเมินเลื่อนขั้น' }]" :key="o.v" class="choice" :class="{ on: modelValue.docType === o.v }">
          <input type="radio" class="sr-only" name="docType" :value="o.v" :checked="modelValue.docType === o.v" @change="set({ docType: o.v })" />{{ o.l }}
        </label>
      </div>
    </fieldset>
    <fieldset v-if="modelValue.docType === 'salary'" class="border-0 p-0 m-0">
      <legend class="font-semibold text-sm mb-2">องค์ที่จะพิมพ์</legend>
      <div class="flex flex-wrap gap-4">
        <label v-for="k in ['c1', 'c2', 'c3']" :key="k" class="check"><input type="checkbox" :checked="modelValue.components.includes(k)" @change="toggleComponent(k, $event.target.checked)" />องค์ {{ k.slice(1) }}</label>
      </div>
    </fieldset>
    <div class="flex flex-col gap-2">
      <label class="flex flex-col gap-1 text-sm">
        <span class="font-semibold">วันที่บนปก</span>
        <input type="date" class="text-input" :value="modelValue.coverDate" @input="set({ coverDate: $event.target.value })" />
      </label>
      <label class="check"><input type="checkbox" :checked="modelValue.attachEvidence" @change="set({ attachEvidence: $event.target.checked })" />แนบรูปหลักฐาน</label>
      <label class="check"><input type="checkbox" :checked="modelValue.signaturePage" @change="set({ signaturePage: $event.target.checked })" />มีหน้าลงนาม</label>
    </div>
  </div>
</template>

<style scoped>
.choice { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); cursor: pointer; font-size: var(--fs-14); }
.choice.on { border-color: var(--brand-600); background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
.choice:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.check { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-size: var(--fs-14); cursor: pointer; }
.check input { width: 20px; height: 20px; accent-color: var(--brand-600); }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; max-width: 220px; }
</style>
