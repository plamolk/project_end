<script setup>
import { computed } from 'vue'
import { COMPONENT_LABELS } from '@/constants/labels'
import LevelPicker from '@/components/LevelPicker.vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const props = defineProps({
  kind: { type: String, required: true }, // c1 | c2 | c3
  itemKey: { type: String, required: true },
  indicator: { type: Object, default: null },
  entries: { type: Array, default: () => [] },
  challenge: { type: Object, default: null },
  c2Self: { type: Object, default: null },
  c3Item: { type: Object, default: null },
  c3Self: { type: Object, default: null },
  selfLevel: { type: Number, default: null },
  selfNote: { type: String, default: '' },
  value: { type: Object, default: () => ({ level: null, comment: '' }) },
  max: { type: Number, default: 4 },
  descriptions: { type: Array, default: () => [] },
  readonly: { type: Boolean, default: false },
  /** โหมดตรวจสอบ (งานบุคลากร/แอดมิน): ไม่มีช่องให้ระดับ แสดงเนื้อหาใน slot แทน */
  review: { type: Boolean, default: false },
})
const emit = defineEmits(['update:value'])
const set = (patch) => emit('update:value', { level: null, comment: '', ...props.value, ...patch })

const heading = computed(() => {
  if (props.kind === 'c1') return { over: props.indicator.part === 'challenge' ? 'องค์ 1 · ประเด็นท้าทาย' : `องค์ 1 · ตัวชี้วัด ${props.indicator.code}`, title: props.indicator.title }
  if (props.kind === 'c2') return { over: 'องค์ 2 · ระดับ 1–5 ทั้งองค์', title: COMPONENT_LABELS.c2 }
  return { over: `องค์ 3 · ข้อ ${props.c3Item.order}`, title: props.c3Item.isPlaceholder ? `[ข้อ ${props.c3Item.order} · รอรายการจากแบบฟอร์มจริง]` : props.c3Item.text }
})
const CHALLENGE_FIELDS = {
  method: [['ชื่อเรื่อง', 'title'], ['สภาพปัญหา', 'problem'], ['วิธีการดำเนินการให้บรรลุผล', 'method']],
  quantitative: [['ผลลัพธ์ที่คาดหวัง เชิงปริมาณ', 'expectedQuantitative'], ['ผลที่เกิดขึ้นจริง', 'actualResult']],
  qualitative: [['ผลลัพธ์ที่คาดหวัง เชิงคุณภาพ', 'expectedQualitative'], ['ผลที่เกิดขึ้นจริง', 'actualResult']],
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <p class="text-sm text-2">{{ heading.over }}</p>
      <h2 class="text-xl font-semibold">{{ heading.title }}</h2>

      <template v-if="kind === 'c1' && indicator.part === 'standard'">
        <p v-if="!entries.length" class="text-sm text-2 mt-3">ครูไม่ได้กรอกรายการในข้อนี้</p>
        <div v-for="(e, i) in entries" :key="e.id" class="blk">
          <p v-if="entries.length > 1" class="text-sm font-semibold">รายการที่ {{ i + 1 }} จาก {{ entries.length }}</p>
          <dl class="dl">
            <dt>งาน (Tasks)</dt><dd>{{ e.tasks || '—' }}</dd>
            <dt>ผลลัพธ์ (Outcomes)</dt><dd>{{ e.outcomes || '—' }}</dd>
            <dt>ตัวชี้วัด (Indicators)</dt><dd class="whitespace-pre-line">{{ e.indicatorText || '—' }}</dd>
          </dl>
          <EvidenceUploader :model-value="e.evidence || []" readonly />
        </div>
      </template>
      <div v-else-if="kind === 'c1' && challenge" class="blk">
        <dl class="dl">
          <template v-for="[label, key] in CHALLENGE_FIELDS[indicator.code]" :key="key"><dt>{{ label }}</dt><dd>{{ challenge[key] || '—' }}</dd></template>
        </dl>
        <EvidenceUploader :model-value="challenge.evidence || []" readonly />
      </div>
      <div v-else-if="kind === 'c2'" class="blk">
        <p v-if="!(c2Self?.tasks || []).length" class="text-sm text-2">ครูไม่ได้ระบุงานที่ได้รับมอบหมาย</p>
        <div v-for="(t, i) in c2Self?.tasks || []" :key="t.id" class="flex flex-col gap-2" :class="{ 'pt-3 border-t': i > 0 }" style="border-color: var(--line)">
          <dl class="dl">
            <dt>งานที่ {{ i + 1 }}</dt><dd class="font-medium">{{ t.title || '—' }}</dd>
            <dt>อ้างอิงคำสั่ง</dt><dd>{{ t.orderRef || '—' }}</dd>
            <dt>ผลการปฏิบัติงาน</dt><dd>{{ t.result || '—' }}</dd>
          </dl>
          <EvidenceUploader :model-value="t.evidence || []" readonly />
        </div>
      </div>
      <div v-else-if="kind === 'c3'" class="blk">
        <dl class="dl"><dt>คำอธิบายการปฏิบัติ</dt><dd>{{ c3Self?.description || '—' }}</dd></dl>
        <EvidenceUploader :model-value="c3Self?.evidence || []" readonly label="รูปหลักฐาน" />
      </div>

      <p v-if="!review" class="self mt-4">
        <span class="text-2">ครูให้ตนเอง</span>
        <strong class="num">{{ selfLevel ? `ระดับ ${selfLevel}` : 'ยังไม่ระบุ' }}</strong>
        <span v-if="selfNote" class="text-2">· {{ selfNote }}</span>
      </p>
    </div>

    <slot v-if="review" />
    <div v-else class="card p-5 sm:p-6 flex flex-col gap-4">
      <LevelPicker data-test="eval-level" :name="`eval-${itemKey}`" :model-value="value?.level ?? null" :max="max" :descriptions="descriptions" :compare-level="selfLevel" :readonly="readonly" label="ระดับที่คุณให้" @update:model-value="set({ level: $event })" />
      <div class="flex flex-col gap-1">
        <VoiceTextarea :id="`comment-${itemKey}`" label="ความเห็นรายข้อ (ไม่บังคับ)" :rows="2" :model-value="value?.comment || ''" :readonly="readonly" @update:model-value="set({ comment: $event })" />
        <span class="text-xs text-2">ครูจะเห็นหลังยืนยันผล</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.blk { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--line); }
.dl { display: grid; grid-template-columns: 170px 1fr; gap: 6px 16px; margin: 0; font-size: var(--fs-14); }
.dl dt { color: var(--text-2); }
.dl dd { margin: 0; }
@media (max-width: 640px) { .dl { grid-template-columns: 1fr; gap: 2px; } .dl dd { margin-bottom: 8px; } }
.self { display: flex; flex-wrap: wrap; gap: 6px; align-items: baseline; padding: 10px 12px; border-radius: var(--radius-control); background: var(--surface-2); font-size: var(--fs-14); }
</style>
