<script setup>
import { computed } from 'vue'
import { IconPencil } from '@tabler/icons-vue'
import { evidenceForRound } from '@/domain/status'
import LevelPicker from '@/components/LevelPicker.vue'
import EvidenceUploader from '@/components/EvidenceUploader.vue'
import VoiceTextarea from '@/components/VoiceTextarea.vue'

const props = defineProps({
  indicator: { type: Object, required: true },
  entries: { type: Array, default: () => [] },
  challenge: { type: Object, default: null },
  value: { type: Object, default: () => ({ level: null, note: '' }) },
  descriptions: { type: Array, default: () => [] },
  max: { type: Number, default: 4 },
  yesNo: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  editPath: { type: String, required: true },
  submittedAt: { type: String, default: null },
})
const emit = defineEmits(['update:value'])

const isChallenge = computed(() => props.indicator.part === 'challenge')
const CHALLENGE_FIELDS = {
  method: [['ชื่อเรื่อง', 'title'], ['สภาพปัญหา', 'problem'], ['วิธีการดำเนินการให้บรรลุผล', 'method']],
  quantitative: [['ผลลัพธ์ที่คาดหวัง เชิงปริมาณ', 'expectedQuantitative'], ['ผลที่เกิดขึ้นจริง', 'actualResult']],
  qualitative: [['ผลลัพธ์ที่คาดหวัง เชิงคุณภาพ', 'expectedQualitative'], ['ผลที่เกิดขึ้นจริง', 'actualResult']],
}
const shown = (list) => evidenceForRound(list || [], props.submittedAt)
const later = (list) => (list || []).length - shown(list).length
const set = (patch) => emit('update:value', { level: null, note: '', ...props.value, ...patch })
</script>

<template>
  <section data-test="self-item" class="flex flex-col gap-4">
    <div class="card p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p class="text-sm text-2">{{ isChallenge ? 'ประเด็นท้าทาย' : `ตัวชี้วัด ${indicator.code}` }}</p>
          <h2 class="text-xl font-semibold">{{ indicator.title }}</h2>
        </div>
        <RouterLink :to="editPath" class="inline-flex items-center gap-1 text-sm" style="min-height: 44px"><IconPencil :size="16" aria-hidden="true" />แก้ใน PA1</RouterLink>
      </div>

      <template v-if="!isChallenge">
        <p v-if="!entries.length" class="text-sm text-2 mt-3">ไม่มีรายการใน PA1</p>
        <div v-for="(e, i) in entries" :key="e.id" class="pa-block">
          <p v-if="entries.length > 1" class="text-sm font-semibold">รายการที่ {{ i + 1 }} จาก {{ entries.length }}</p>
          <dl class="pa-dl">
            <dt>งาน (Tasks)</dt><dd>{{ e.tasks || '—' }}</dd>
            <dt>ผลลัพธ์ (Outcomes)</dt><dd>{{ e.outcomes || '—' }}</dd>
            <dt>ตัวชี้วัด (Indicators)</dt><dd class="whitespace-pre-line">{{ e.indicatorText || '—' }}</dd>
          </dl>
          <EvidenceUploader :model-value="shown(e.evidence)" readonly />
          <p v-if="later(e.evidence)" class="text-xs text-2">หลักฐานที่แนบหลังส่งแบบนี้ {{ later(e.evidence) }} ไฟล์ จะใช้ในรอบถัดไป</p>
        </div>
      </template>
      <div v-else-if="challenge" class="pa-block">
        <dl class="pa-dl">
          <template v-for="[label, key] in CHALLENGE_FIELDS[indicator.code]" :key="key">
            <dt>{{ label }}</dt><dd>{{ challenge[key] || '—' }}</dd>
          </template>
        </dl>
        <EvidenceUploader :model-value="shown(challenge.evidence)" readonly />
      </div>
    </div>

    <div class="card p-5 sm:p-6 flex flex-col gap-4">
      <LevelPicker data-test="self-level" :model-value="value?.level ?? null" :max="max" :yes-no="yesNo" :descriptions="descriptions" :readonly="readonly" label="ระดับที่ประเมินตนเอง" @update:model-value="set({ level: $event })" />
      <VoiceTextarea :id="`note-${indicator.id}`" label="เหตุผลประกอบสั้นๆ (ไม่บังคับ)" :rows="2" :model-value="value?.note || ''" :readonly="readonly" @update:model-value="set({ note: $event })" />
    </div>
  </section>
</template>

<style scoped>
.pa-block { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--line); }
.pa-dl { display: grid; grid-template-columns: 170px 1fr; gap: 6px 16px; margin: 0; font-size: var(--fs-14); }
.pa-dl dt { color: var(--text-2); }
.pa-dl dd { margin: 0; }
@media (max-width: 640px) { .pa-dl { grid-template-columns: 1fr; gap: 2px; } .pa-dl dd { margin-bottom: 8px; } }
</style>
