<script setup>
import { computed } from 'vue'
const props = defineProps({
  options: { type: Object, required: true },
  outline: { type: Object, default: null },
})
const pages = computed(() => {
  const o = props.options
  const list = [{ title: 'ปก', kind: 'cover' }]
  if (o.docType === 'pa') {
    list.push({ title: 'สารบัญ' }, { title: 'ภาระงาน' })
    if (props.outline?.hasWorkloadEvidence) list.push({ title: 'ตารางสอน' })
    for (const i of props.outline?.indicators || []) list.push({ title: `ตัวชี้วัด ${i.code}` })
    list.push({ title: 'ประเด็นท้าทาย' })
    if (o.attachEvidence && props.outline?.evidenceCount) list.push({ title: `ภาคผนวก หลักฐาน ${props.outline.evidenceCount} รายการ` })
  } else {
    if (o.components.includes('c1')) list.push({ title: 'องค์ 1 ตอนที่ 1' }, { title: 'องค์ 1 ตอนที่ 2' })
    if (o.components.includes('c2')) list.push({ title: 'องค์ 2' })
    if (o.components.includes('c3')) list.push({ title: 'องค์ 3' })
    list.push({ title: 'สรุปคะแนน' })
    if (o.attachEvidence) list.push({ title: 'ภาคผนวก หลักฐาน' })
  }
  if (o.signaturePage) list.push({ title: 'หน้าลงนาม' })
  return list
})
</script>

<template>
  <div>
    <p class="text-sm text-2 mb-2">ตัวอย่างหน้าในเล่ม {{ pages.length }} หน้า (ภาพจำลอง)</p>
    <ol class="grid gap-3 m-0 p-0 list-none" style="grid-template-columns: repeat(auto-fill, minmax(92px, 1fr))">
      <li v-for="(p, i) in pages" :key="i" data-test="pdf-page" class="flex flex-col items-center gap-1">
        <div class="sheet" :class="{ cover: p.kind === 'cover' }" aria-hidden="true">
          <span v-for="n in (p.kind === 'cover' ? 2 : 5)" :key="n" class="line" :style="{ width: `${90 - (n % 3) * 18}%` }" />
        </div>
        <span class="text-xs text-center text-2 leading-tight">หน้า {{ i + 1 }} · {{ p.title }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.sheet { width: 100%; aspect-ratio: 1 / 1.414; border: 1px solid var(--line-strong); border-radius: 4px; background: #fff; padding: 10px 8px; display: flex; flex-direction: column; gap: 6px; }
.sheet.cover { justify-content: center; align-items: center; border-top: 4px solid var(--brand-600); }
.line { display: block; height: 4px; border-radius: 2px; background: var(--surface-2); }
.cover .line { background: var(--line); }
</style>
