<script setup>
import '@fontsource/sarabun/400.css'
import '@fontsource/sarabun/700.css'
import './doc.css'

defineProps({
  /** ข้อความหัวกระดาษ (ซ้าย / ขวา) · ปกไม่มีหัวกระดาษ */
  head: { type: Array, default: () => [] },
  cover: { type: Boolean, default: false },
})
</script>

<template>
  <section data-test="doc-sheet" class="doc-sheet" :class="{ 'doc-cover': cover }">
    <header v-if="head.length" class="doc-head"><span>{{ head[0] }}</span><span>{{ head[1] }}</span></header>
    <div class="doc-body"><slot /></div>
    <footer class="doc-foot"><span>ตัวอย่าง ยังไม่ใช่แบบฟอร์มทางการ</span><span>สร้างจากระบบประเมินบุคลากร</span></footer>
  </section>
</template>
