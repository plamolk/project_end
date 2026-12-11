<script setup>
import { computed } from 'vue'
import { IconCircleCheck, IconPencil, IconLock, IconSend, IconCircleDashed, IconCircle, IconClock, IconBan } from '@tabler/icons-vue'
import { STATUS_LABELS } from '@/constants/labels'
import { GRADES } from '@/domain/grade'

const props = defineProps({
  kind: { type: String, required: true },
  value: { type: [String, Object], default: null },
})

const TONES = {
  neutral: { bg: 'var(--surface-2)', fg: 'var(--text-2)', border: 'var(--line)' },
  success: { bg: 'var(--success-50)', fg: 'var(--success-700)', border: '#CFE3CF' },
  warning: { bg: 'var(--warning-50)', fg: 'var(--warning-700)', border: '#F1DDAF' },
  info: { bg: 'var(--info-50)', fg: 'var(--info-700)', border: '#C9DAF0' },
  brand: { bg: 'var(--brand-50)', fg: 'var(--brand-700)', border: 'var(--brand-100)' },
}

const MAP = {
  pa: { draft: ['warning', IconPencil], submitted: ['success', IconCircleCheck] },
  salary: { not_open: ['neutral', IconLock], draft: ['warning', IconPencil], submitted: ['info', IconSend], locked: ['neutral', IconLock], completed: ['success', IconCircleCheck] },
  assignment: { pending: ['neutral', IconCircleDashed], draft: ['warning', IconPencil], confirmed: ['success', IconCircleCheck] },
  round: { draft: ['neutral', IconCircleDashed], open: ['success', IconClock], closed: ['neutral', IconLock] },
  account: { active: ['success', IconCircleCheck], never_logged_in: ['neutral', IconCircleDashed], disabled: ['neutral', IconBan] },
}

const view = computed(() => {
  const { kind, value } = props
  if (kind === 'grade') {
    const g = GRADES.find((x) => x.key === value)
    return { label: g?.label || '—', tone: value === 'improve' ? 'brand' : 'neutral', icon: IconCircle }
  }
  if (kind === 'progress') {
    const done = value?.done ?? 0
    const total = value?.total ?? 0
    return { label: `${done} / ${total}`, tone: total && done === total ? 'success' : 'neutral', icon: total && done === total ? IconCircleCheck : IconCircleDashed }
  }
  const [tone, icon] = MAP[kind]?.[value] || ['neutral', IconCircle]
  return { label: STATUS_LABELS[kind]?.[value] || value || '—', tone, icon }
})
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap num" :style="{ background: TONES[view.tone].bg, color: TONES[view.tone].fg, border: `1px solid ${TONES[view.tone].border}` }">
    <component :is="view.icon" :size="14" aria-hidden="true" />
    {{ view.label }}
  </span>
</template>
