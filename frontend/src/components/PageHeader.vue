<script setup>
import { computed } from 'vue'
import { IconChevronRight, IconLoader2, IconCheck, IconAlertTriangle } from '@tabler/icons-vue'
import { formatThaiTime } from '@/utils/format'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  breadcrumb: { type: Array, default: () => [] },
  autosave: { type: Object, default: null },
})

const saveText = computed(() => {
  const a = props.autosave
  if (!a) return ''
  if (a.state === 'saving') return 'กำลังบันทึก…'
  if (a.state === 'error') return 'บันทึกไม่สำเร็จ ลองใหม่'
  if (a.state === 'saved' && a.savedAt) return `บันทึกแล้ว ${formatThaiTime(a.savedAt)}`
  return ''
})
</script>

<template>
  <header class="mb-5">
    <nav v-if="breadcrumb.length" aria-label="breadcrumb" class="mb-2">
      <ol class="flex flex-wrap items-center gap-1 m-0 p-0 list-none text-sm text-2">
        <li v-for="(b, i) in breadcrumb" :key="i" class="flex items-center gap-1">
          <RouterLink v-if="b.to && i < breadcrumb.length - 1" :to="b.to" class="text-2 crumb">{{ b.label }}</RouterLink>
          <span v-else :aria-current="i === breadcrumb.length - 1 ? 'page' : undefined">{{ b.label }}</span>
          <IconChevronRight v-if="i < breadcrumb.length - 1" :size="14" aria-hidden="true" />
        </li>
      </ol>
    </nav>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h1 style="font-size: var(--fs-24)">{{ title }}</h1>
        <p v-if="subtitle || saveText" class="text-sm text-2 mt-1 flex flex-wrap items-center gap-x-2">
          <span v-if="subtitle">{{ subtitle }}</span>
          <span v-if="subtitle && saveText" aria-hidden="true">·</span>
          <span v-if="saveText" class="inline-flex items-center gap-1" role="status">
            <IconLoader2 v-if="autosave.state === 'saving'" :size="14" class="animate-spin" aria-hidden="true" />
            <IconCheck v-else-if="autosave.state === 'saved'" :size="14" aria-hidden="true" />
            <IconAlertTriangle v-else :size="14" aria-hidden="true" />
            {{ saveText }}
          </span>
        </p>
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap gap-2">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<style scoped>
/* พื้นที่กดสูง 44px โดยไม่ดันความสูงของแถว */
.crumb { display: inline-block; padding: 12px 2px; margin: -12px -2px; }
</style>
