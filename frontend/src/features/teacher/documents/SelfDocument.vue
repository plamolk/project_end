<script setup>
import { computed } from 'vue'
import { buildSelfDoc } from '@/domain/documents'
import { COMPONENT_LABELS } from '@/constants/labels'
import { formatScore, formatThaiDate } from '@/utils/format'
import DocSheet from './DocSheet.vue'
import DocEvidence from './DocEvidence.vue'

const props = defineProps({
  /** ผลจาก api.teacher.getDocuments (ต้องมี self) */
  docs: { type: Object, required: true },
  options: { type: Object, required: true },
})

const doc = computed(() => buildSelfDoc(props.docs.pa, props.docs.self.evaluation))
const s = computed(() => doc.value.scores)
const roundText = computed(() => (props.docs.round ? `รอบที่ ${props.docs.round.number} ปีงบประมาณ ${props.docs.round.fiscalYear}` : ''))
const head = computed(() => [`แบบประเมินตนเอง ${roundText.value}`, props.docs.teacher.name])
const submitted = computed(() => props.docs.self.evaluation.status !== 'draft')
const lv = (v) => (v === null || v === undefined ? '—' : v)
const lvOf = (r) => (r.type === 'yes_no' ? (typeof r.level === 'number' ? (r.level ? 'มี' : 'ไม่มี') : '—') : lv(r.level))
const maxText = (r) => (r.type === 'yes_no' ? 'มี/ไม่มี' : r.max)
const sumOf = (rows) => rows.reduce((n, r) => n + (r.level || 0), 0)
const maxOf = (rows) => rows.reduce((n, r) => n + r.max, 0)
</script>

<template>
  <div class="doc" data-test="doc-self">
    <DocSheet :head="head">
      <h1>แบบประเมินตนเอง</h1>
      <p class="text-center">ประกอบการประเมินเลื่อนเงินเดือน (ว 23/2564) {{ roundText }}</p>
      <dl class="doc-info">
        <dt>ชื่อผู้รับการประเมิน</dt><dd>{{ docs.teacher.name }}</dd>
        <dt>ตำแหน่ง</dt><dd>{{ docs.teacher.standingLabel }}</dd>
        <dt>แผนกวิชา</dt><dd>{{ docs.teacher.departmentName || '—' }}</dd>
        <dt>สถานศึกษา</dt><dd>{{ docs.college }}</dd>
        <dt>สถานะ</dt><dd>{{ submitted ? 'ส่งแล้ว' : 'ร่าง (ยังไม่ได้ส่ง)' }}</dd>
      </dl>

      <h2>องค์ประกอบที่ 1 {{ COMPONENT_LABELS.c1 }} ({{ doc.full.c1 }} คะแนน)</h2>
      <h3>ตอนที่ 1 ตามข้อตกลงในการพัฒนางาน ({{ doc.full.part1 }} คะแนน)</h3>
      <table class="doc-table">
        <thead><tr><th class="num">ข้อ</th><th>ตัวชี้วัด</th><th class="num">ระดับที่ได้</th><th class="num">ระดับเต็ม</th></tr></thead>
        <tbody>
          <tr v-for="r in doc.part1" :key="r.code" :data-test="`part1-row-${r.code}`"><td class="num">{{ r.code }}</td><td>{{ r.title }}</td><td class="num">{{ lvOf(r) }}</td><td class="num">{{ maxText(r) }}</td></tr>
          <tr><th colspan="2">รวมระดับ</th><th class="num">{{ sumOf(doc.part1) }}</th><th class="num">{{ maxOf(doc.part1) }}</th></tr>
        </tbody>
      </table>
      <p class="doc-score">คะแนนตอนที่ 1 = {{ formatScore(s.c1Part1) }} / {{ doc.full.part1 }}</p>
    </DocSheet>

    <DocSheet :head="head">
      <h3>ตอนที่ 2 ประเด็นท้าทาย ({{ doc.full.part2 }} คะแนน)</h3>
      <table class="doc-table">
        <thead><tr><th>รายการ</th><th class="num">ระดับที่ได้</th><th class="num">ระดับเต็ม</th></tr></thead>
        <tbody>
          <tr v-for="r in doc.challenge" :key="r.code"><td>{{ r.title }}</td><td class="num">{{ lvOf(r) }}</td><td class="num">{{ maxText(r) }}</td></tr>
        </tbody>
      </table>
      <p class="doc-score">คะแนนตอนที่ 2 = {{ formatScore(s.c1Part2) }} / {{ doc.full.part2 }} · รวมองค์ประกอบที่ 1 = {{ formatScore(s.c1) }} / {{ doc.full.c1 }}</p>

      <h2>องค์ประกอบที่ 2 {{ COMPONENT_LABELS.c2 }} ({{ doc.full.c2 }} คะแนน)</h2>
      <table class="doc-table">
        <thead><tr><th class="num">ที่</th><th>งานที่ได้รับมอบหมาย</th><th>ผลการปฏิบัติงาน</th></tr></thead>
        <tbody>
          <tr v-if="!doc.c2.tasks.length"><td colspan="3" class="doc-empty">ยังไม่ได้กรอก</td></tr>
          <tr v-for="(t, i) in doc.c2.tasks" :key="i">
            <td class="num">{{ i + 1 }}</td>
            <td>{{ t.title || '—' }}<template v-if="t.orderRef"> ({{ t.orderRef }})</template></td>
            <td>{{ t.result || '—' }}</td>
          </tr>
        </tbody>
      </table>
      <p class="doc-score">ระดับที่ได้ {{ lvOf(doc.c2) }}<template v-if="doc.c2.type !== 'yes_no'"> จาก {{ doc.c2.max }}</template> · คะแนน = {{ formatScore(s.c2) }} / {{ doc.full.c2 }}</p>

      <h2>องค์ประกอบที่ 3 {{ COMPONENT_LABELS.c3 }} ({{ doc.full.c3 }} คะแนน)</h2>
      <table class="doc-table">
        <thead><tr><th class="num">ข้อ</th><th>รายการ</th><th class="num">ระดับที่ได้</th><th class="num">ระดับเต็ม</th></tr></thead>
        <tbody>
          <tr v-for="r in doc.c3" :key="r.order" :data-test="`c3-row-${r.order}`"><td class="num">{{ r.order }}</td><td>{{ r.title }}</td><td class="num">{{ lvOf(r) }}</td><td class="num">{{ maxText(r) }}</td></tr>
        </tbody>
      </table>
      <p class="doc-score">คะแนนองค์ประกอบที่ 3 = {{ formatScore(s.c3) }} / {{ doc.full.c3 }}</p>
    </DocSheet>

    <DocSheet :head="head">
      <h2>สรุปคะแนนประเมินตนเอง</h2>
      <table class="doc-table">
        <thead><tr><th>องค์ประกอบ</th><th class="num">คะแนนเต็ม</th><th class="num">คะแนนที่ได้</th></tr></thead>
        <tbody>
          <tr><td>องค์ประกอบที่ 1 ตอนที่ 1</td><td class="num">{{ doc.full.part1 }}</td><td class="num">{{ formatScore(s.c1Part1) }}</td></tr>
          <tr><td>องค์ประกอบที่ 1 ตอนที่ 2</td><td class="num">{{ doc.full.part2 }}</td><td class="num">{{ formatScore(s.c1Part2) }}</td></tr>
          <tr><td>องค์ประกอบที่ 2</td><td class="num">{{ doc.full.c2 }}</td><td class="num">{{ formatScore(s.c2) }}</td></tr>
          <tr><td>องค์ประกอบที่ 3</td><td class="num">{{ doc.full.c3 }}</td><td class="num">{{ formatScore(s.c3) }}</td></tr>
          <tr data-test="self-total"><th>รวม</th><th class="num">100</th><th class="num">{{ formatScore(s.total) }} / 100</th></tr>
        </tbody>
      </table>

      <h2>หลักฐานประกอบ ({{ doc.evidence.length }} รายการ)</h2>
      <p v-if="!doc.evidence.length" class="doc-empty">ไม่มีหลักฐานแนบ</p>
      <DocEvidence v-else :items="doc.evidence" :show-images="options.attachEvidence" />

      <div class="doc-signs">
        <div />
        <div class="doc-sign">
          <p class="line">ลงชื่อ ........................................</p>
          <p>({{ docs.teacher.name }})</p>
          <p>ผู้รับการประเมิน</p>
          <p>{{ formatThaiDate(options.coverDate, 'long') }}</p>
        </div>
      </div>
      <p class="doc-note">หมายเหตุ: ผู้ลงนามและหน้าที่ต้องมียังรอคำตอบ (README Q9)</p>
    </DocSheet>
  </div>
</template>
