<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'
import { expectedLevelOf } from '@/constants/expected-level'

const props = defineProps({
  challenge: { type: Object, required: true },
  focus: { type: String, default: 'method' },
  lockedText: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  standing: { type: String, default: '' },
})
const emit = defineEmits(['update:challenge'])
const root = ref(null)

const set = (key, value) => emit('update:challenge', { ...props.challenge, [key]: value })
const textLocked = () => props.readonly || props.lockedText
const SECTION_OF = { method: 'sec-method', quantitative: 'sec-quantitative', qualitative: 'sec-qualitative' }

async function scrollToFocus() {
  await nextTick()
  root.value?.querySelector(`[data-section="${SECTION_OF[props.focus]}"]`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
}
onMounted(() => { if (props.focus !== 'method') scrollToFocus() })
watch(() => props.focus, scrollToFocus)
</script>

<template>
  <section ref="root" class="card p-5 sm:p-6 flex flex-col gap-4">
    <div>
      <p class="text-sm text-2">ประเด็นท้าทาย</p>
      <h2 class="text-xl font-semibold">เรื่องที่จะพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียน</h2>
      <p class="text-sm text-2 mt-1">กรอกในฟอร์มเดียว รายการซ้ายนับเป็น 3 ข้อ: วิธีดำเนินการ · ผลเชิงปริมาณ · ผลเชิงคุณภาพ</p>
    </div>
    <p v-if="expectedLevelOf(standing)" data-test="expected-level" class="expected text-sm">
      <span class="font-semibold block mb-1">ระดับการปฏิบัติที่คาดหวังตามวิทยฐานะ</span>{{ expectedLevelOf(standing) }}
    </p>

    <div class="sec" data-section="sec-method" :class="{ focus: focus === 'method' }">
      <label for="challenge-title" class="font-semibold text-sm">ชื่อเรื่อง</label>
      <input id="challenge-title" data-test="challenge-title" type="text" class="text-input" :value="challenge.title" :readonly="textLocked()" @input="set('title', $event.target.value)" />
      <VoiceTextarea data-test="field-problem" id="challenge-problem" label="สภาพปัญหาของผู้เรียนและการจัดการเรียนรู้" :model-value="challenge.problem" :readonly="textLocked()" @update:model-value="set('problem', $event)" />
      <VoiceTextarea data-test="field-method" id="challenge-method" label="วิธีการดำเนินการให้บรรลุผล" :model-value="challenge.method" :readonly="textLocked()" @update:model-value="set('method', $event)" />
    </div>
    <div class="sec" data-section="sec-quantitative" :class="{ focus: focus === 'quantitative' }">
      <VoiceTextarea data-test="field-quantitative" id="challenge-quantitative" label="ผลลัพธ์การพัฒนาที่คาดหวัง เชิงปริมาณ" :model-value="challenge.expectedQuantitative" :readonly="textLocked()" :rows="3" @update:model-value="set('expectedQuantitative', $event)" />
    </div>
    <div class="sec" data-section="sec-qualitative" :class="{ focus: focus === 'qualitative' }">
      <VoiceTextarea data-test="field-qualitative" id="challenge-qualitative" label="ผลลัพธ์การพัฒนาที่คาดหวัง เชิงคุณภาพ" :model-value="challenge.expectedQualitative" :readonly="textLocked()" :rows="3" @update:model-value="set('expectedQualitative', $event)" />
    </div>
    <div class="sec">
      <p class="mb-1"><span class="tag">กรอกตอนปลายรอบ</span></p>
      <VoiceTextarea data-test="field-actual" id="challenge-actual" label="ผลที่เกิดขึ้นจริง" :model-value="challenge.actualResult" :readonly="readonly" :rows="3" hint="ไม่บังคับตอนส่ง PA1 เพิ่มได้ตลอดปีงบ" @update:model-value="set('actualResult', $event)" />
    </div>
    <EvidenceUploader :model-value="challenge.evidence || []" :readonly="readonly" label="หลักฐานประเด็นท้าทาย" @update:model-value="set('evidence', $event)" />
  </section>
</template>

<style scoped>
.expected { padding: 12px 14px; border-left: 3px solid var(--brand-600); background: var(--surface-2); border-radius: var(--radius-control); line-height: 1.7; }
.sec { display: flex; flex-direction: column; gap: 12px; padding-left: 12px; border-left: 3px solid transparent; }
.sec.focus { border-left-color: var(--brand-600); }
.text-input { width: 100%; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; }
.text-input[readonly] { background: var(--surface-2); border-color: var(--line); }
.tag { display: inline-block; font-size: var(--fs-12); font-weight: 500; padding: 0 8px; border-radius: 999px; background: var(--info-50); color: var(--info-700); }
</style>
