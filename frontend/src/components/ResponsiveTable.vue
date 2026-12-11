<script setup>
import { computed, ref } from 'vue'
import { IconChevronDown, IconChevronUp } from '@tabler/icons-vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

const props = defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, required: true },
  rowKey: { type: String, default: 'id' },
  expandable: { type: Boolean, default: false },
  caption: { type: String, default: '' },
  emptyText: { type: String, default: 'ไม่มีข้อมูล' },
})

const { isMobile } = useBreakpoint()
const open = ref(new Set())
const primary = computed(() => props.columns.find((c) => c.primary) || props.columns[0])
const rest = computed(() => props.columns.filter((c) => c !== primary.value))

function toggle(key) {
  const next = new Set(open.value)
  next.has(key) ? next.delete(key) : next.add(key)
  open.value = next
}
</script>

<template>
  <div>
    <p v-if="!rows.length" class="text-2 text-sm py-6 text-center">{{ emptyText }}</p>
    <ul v-else-if="isMobile" class="m-0 p-0 list-none flex flex-col gap-3">
      <li v-for="row in rows" :key="row[rowKey]" data-test="row-card" class="card p-4">
        <slot name="mobile-card" :row="row">
          <div class="font-semibold mb-2"><slot :name="`cell-${primary.key}`" :row="row" :value="row[primary.key]">{{ row[primary.key] }}</slot></div>
          <dl class="m-0 grid gap-x-3 gap-y-1 text-sm" style="grid-template-columns: auto 1fr">
            <template v-for="c in rest" :key="c.key">
              <dt class="text-2">{{ c.label }}</dt>
              <dd class="m-0 min-w-0"><slot :name="`cell-${c.key}`" :row="row" :value="row[c.key]">{{ row[c.key] }}</slot></dd>
            </template>
          </dl>
        </slot>
        <template v-if="expandable">
          <button type="button" data-test="expand" class="mt-3 inline-flex items-center gap-1 text-sm" style="min-height: 44px; color: var(--info-700)" :aria-expanded="open.has(row[rowKey])" @click="toggle(row[rowKey])">
            <component :is="open.has(row[rowKey]) ? IconChevronUp : IconChevronDown" :size="16" aria-hidden="true" />
            {{ open.has(row[rowKey]) ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียด' }}
          </button>
          <div v-if="open.has(row[rowKey])" class="mt-2"><slot name="expanded" :row="row" /></div>
        </template>
      </li>
    </ul>
    <div v-else class="overflow-x-auto card">
      <table class="w-full text-sm" style="border-collapse: collapse">
        <caption v-if="caption" class="sr-only">{{ caption }}</caption>
        <thead>
          <tr style="background: var(--surface-2)">
            <th v-for="c in columns" :key="c.key" scope="col" class="px-4 py-3 font-semibold text-left whitespace-nowrap" :class="c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''">{{ c.label }}</th>
            <th v-if="expandable" scope="col"><span class="sr-only">รายละเอียด</span></th>
          </tr>
        </thead>
        <tbody>
          <template v-for="row in rows" :key="row[rowKey]">
            <tr style="border-top: 1px solid var(--line)">
              <td v-for="c in columns" :key="c.key" class="px-4 py-3 align-top" :class="c.align === 'right' ? 'text-right num' : c.align === 'center' ? 'text-center' : ''">
                <slot :name="`cell-${c.key}`" :row="row" :value="row[c.key]">{{ row[c.key] }}</slot>
              </td>
              <td v-if="expandable" class="px-2 py-2 text-right">
                <button type="button" data-test="expand" class="inline-flex items-center gap-1 px-2 rounded-md" style="min-height: 44px; color: var(--info-700)" :aria-expanded="open.has(row[rowKey])" @click="toggle(row[rowKey])">
                  {{ open.has(row[rowKey]) ? 'ซ่อน' : 'รายละเอียด' }}
                  <component :is="open.has(row[rowKey]) ? IconChevronUp : IconChevronDown" :size="16" aria-hidden="true" />
                </button>
              </td>
            </tr>
            <tr v-if="expandable && open.has(row[rowKey])">
              <td :colspan="columns.length + 1" class="px-4 pb-4" style="background: var(--surface-2)"><slot name="expanded" :row="row" /></td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
