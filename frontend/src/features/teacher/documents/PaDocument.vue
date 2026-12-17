<script setup>
import { computed } from 'vue'
import logoUrl from '@/assets/brand/ovec-logo.svg'
import { buildPaDoc } from '@/domain/documents'
import { formatThaiDate } from '@/utils/format'
import { expectedLevelOf } from '@/constants/expected-level'
import DocSheet from './DocSheet.vue'
import DocEvidence from './DocEvidence.vue'

const props = defineProps({
  /** ผลจาก api.teacher.getDocuments */
  docs: { type: Object, required: true },
  options: { type: Object, required: true },
})

const doc = computed(() => buildPaDoc(props.docs.pa))
const year = computed(() => props.docs.pa.fiscalYear)
const head = computed(() => [`PA1 ข้อตกลงในการพัฒนางาน ปีงบประมาณ ${year.value}`, props.docs.teacher.name])
const expectedLevel = computed(() => expectedLevelOf(props.docs.pa.standing))
const EMPTY = 'ยังไม่ได้กรอก'
const or = (v) => (v && String(v).trim() ? v : EMPTY)
const challengeRows = computed(() => {
  const c = doc.value.challenge
  return [
    ['ประเด็นท้าทาย', c.title],
    ['สภาพปัญหาของผู้เรียนและการจัดการเรียนรู้', c.problem],
    ['วิธีการดำเนินการให้บรรลุผล', c.method],
    ['ผลลัพธ์ที่คาดหวังเชิงปริมาณ', c.expectedQuantitative],
    ['ผลลัพธ์ที่คาดหวังเชิงคุณภาพ', c.expectedQualitative],
  ]
})
const challengeEmpty = computed(() => challengeRows.value.every(([, v]) => !String(v || '').trim()))
</script>

<template>
  <div class="doc" data-test="doc-pa">
    <DocSheet cover>
      <img :src="logoUrl" alt="ตราสำนักงานคณะกรรมการการอาชีวศึกษา" />
      <p class="big">ข้อตกลงในการพัฒนางาน (PA1)</p>
      <p>ตามหลักเกณฑ์และวิธีการประเมินตำแหน่งครู (ว 9/2564)</p>
      <p>ปีงบประมาณ {{ year }}</p>
      <div class="who">
        <p><strong>{{ docs.teacher.name }}</strong></p>
        <p>ตำแหน่ง {{ docs.teacher.standingLabel }}</p>
        <p>แผนกวิชา{{ docs.teacher.departmentName }}</p>
        <p>{{ docs.college }}</p>
        <p>สำนักงานคณะกรรมการการอาชีวศึกษา</p>
      </div>
      <p class="mt-6">{{ formatThaiDate(options.coverDate, 'long') }}</p>
    </DocSheet>

    <DocSheet :head="head">
      <h1>ข้อตกลงในการพัฒนางาน</h1>
      <dl class="doc-info">
        <dt>ชื่อ</dt><dd>{{ docs.teacher.name }}</dd>
        <dt>ตำแหน่ง</dt><dd>{{ docs.teacher.standingLabel }}</dd>
        <dt>แผนกวิชา</dt><dd>{{ docs.teacher.departmentName || '—' }}</dd>
        <dt>สถานศึกษา</dt><dd>{{ docs.college }}</dd>
      </dl>
      <h2>ส่วนที่ 1 ข้อตกลงในการพัฒนางานตามมาตรฐานตำแหน่ง</h2>
      <h3>1. ภาระงาน</h3>
      <template v-for="sem in doc.semesters" :key="sem.semester">
        <p><strong>ภาคเรียนที่ {{ sem.semester }}</strong></p>
        <table class="doc-table" data-test="pa-workload">
          <thead><tr><th>หมวด</th><th>รายการ</th><th class="num">ชั่วโมง/สัปดาห์</th></tr></thead>
          <tbody>
            <template v-for="w in sem.workload" :key="w.code">
              <tr v-if="!w.rows.length"><td>{{ w.code }} {{ w.title }}</td><td class="doc-empty">{{ EMPTY }}</td><td class="num">0</td></tr>
              <tr v-for="(r, i) in w.rows" :key="`${w.code}-${i}`">
                <td>{{ i === 0 ? `${w.code} ${w.title}` : '' }}</td>
                <td>{{ r.title }}<template v-if="r.detail && r.detail !== '—'"> ({{ r.detail }})</template></td>
                <td class="num">{{ r.hours }}</td>
              </tr>
            </template>
            <tr><th colspan="2">รวมภาคเรียนที่ {{ sem.semester }}</th><th class="num">{{ sem.totalHours }}</th></tr>
          </tbody>
        </table>
      </template>
    </DocSheet>

    <DocSheet v-for="a in doc.areas" :key="a.area" :head="head">
      <h3>2. งานที่จะปฏิบัติตามมาตรฐานตำแหน่ง · {{ a.title }}</h3>
      <div v-for="ind in a.indicators" :key="ind.code" class="doc-block" :data-test="`pa-indicator-${ind.code}`">
        <p><strong>{{ ind.code }} {{ ind.title }}</strong></p>
        <table class="doc-table">
          <thead><tr><th>งาน (Tasks)</th><th>ผลลัพธ์ (Outcomes)</th><th>ตัวชี้วัด (Indicators)</th></tr></thead>
          <tbody>
            <tr v-if="!ind.entries.length"><td colspan="3" class="doc-empty">{{ EMPTY }}</td></tr>
            <tr v-for="(e, i) in ind.entries" :key="i">
              <td>{{ or(e.tasks) }}</td><td>{{ or(e.outcomes) }}</td><td>{{ or(e.indicatorText) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </DocSheet>

    <DocSheet :head="head">
      <h2>ส่วนที่ 2 ข้อตกลงในการพัฒนางานที่เป็นประเด็นท้าทาย</h2>
      <p v-if="expectedLevel" data-test="pa-expected-level" class="doc-para">{{ expectedLevel }}</p>
      <div data-test="pa-challenge">
        <p v-if="challengeEmpty" class="doc-empty">{{ EMPTY }}</p>
        <template v-else>
          <div v-for="[label, value] in challengeRows" :key="label" class="doc-block">
            <p><strong>{{ label }}</strong></p>
            <p :class="{ 'doc-empty': !String(value || '').trim() }">{{ or(value) }}</p>
          </div>
          <div v-if="doc.challenge.actualResult" class="doc-block">
            <p><strong>ผลที่เกิดขึ้นจริง</strong></p>
            <p>{{ doc.challenge.actualResult }}</p>
          </div>
        </template>
      </div>

      <div class="doc-signs">
        <div class="doc-sign">
          <p class="line">ลงชื่อ ........................................</p>
          <p>({{ docs.teacher.name }})</p>
          <p>ผู้จัดทำข้อตกลง</p>
          <p>วันที่ ......../......../........</p>
        </div>
        <div class="doc-sign">
          <p class="line">ลงชื่อ ........................................</p>
          <p>({{ docs.signerName || '........................................' }})</p>
          <p>ผู้อำนวยการ{{ docs.college }}</p>
          <p>วันที่ ......../......../........</p>
        </div>
      </div>
      <p class="doc-note">หมายเหตุ: ผู้ลงนามและหน้าที่ต้องมียังรอคำตอบ (README Q9)</p>
    </DocSheet>

    <DocSheet v-if="options.attachEvidence && doc.evidence.length" :head="head">
      <h2>ภาคผนวก หลักฐานประกอบ ({{ doc.evidence.length }} รายการ)</h2>
      <DocEvidence :items="doc.evidence" show-images />
    </DocSheet>
  </div>
</template>
