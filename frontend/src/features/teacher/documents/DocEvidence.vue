<script setup>
import { computed } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  /** แสดงรูปจริงเมื่อเป็นรูปที่มี URL · อย่างอื่นแสดงเป็นข้อความ */
  showImages: { type: Boolean, default: false },
})

const list = computed(() =>
  props.items.map((e) => ({
    id: e.id,
    image: props.showImages && e.kind !== 'link' && (e.mime || '').startsWith('image/') && !!e.url,
    url: e.url || '',
    kind: e.kind === 'link' ? 'ลิงก์' : 'ไฟล์',
    name: e.name || e.url || 'ไม่มีชื่อ',
    caption: e.caption || '',
  })),
)
</script>

<template>
  <ul class="doc-evidence m-0 p-0" :class="{ compact: !list.some((e) => e.image) }">
    <li v-for="e in list" :key="e.id" data-test="doc-evidence-item">
      <img v-if="e.image" class="evidence-img" :src="e.url" :alt="e.name" />
      <span>[{{ e.kind }}] {{ e.name }}</span>
      <span v-if="e.kind === 'ลิงก์' && e.url && e.url !== e.name" class="block">{{ e.url }}</span>
      <span v-if="e.caption" class="block">{{ e.caption }}</span>
    </li>
  </ul>
</template>
