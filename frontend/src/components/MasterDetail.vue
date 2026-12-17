<script>
/** ข้อถัดไป/ก่อนหน้าแบบข้ามกลุ่ม · ไม่มีคืน null */
export function neighborKey(groups, key, step) {
  const flat = groups.flatMap((g) => g.items.map((i) => i.key))
  const i = flat.indexOf(key)
  if (i < 0) return null
  return flat[i + step] ?? null
}

/** ตรวจ itemKey จาก URL: ไม่มีอยู่จริงให้กลับข้อแรก (คอม) หรือหน้ารายการ (มือถือ) */
export function resolveItemKey(groups, key, isMobile) {
  const flat = groups.flatMap((g) => g.items.map((i) => i.key))
  const first = flat[0] ?? null
  if (key && flat.includes(key)) return { key, redirect: false }
  if (key) return { key: isMobile ? null : first, redirect: true }
  return isMobile ? { key: null, redirect: false } : { key: first, redirect: true }
}
</script>

<script setup>
import { computed } from 'vue'
import { IconCircle, IconCircleCheck, IconPencil, IconAlertCircle, IconAlertTriangle, IconLock, IconChevronLeft, IconChevronRight, IconArrowLeft } from '@tabler/icons-vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

const props = defineProps({
  groups: { type: Array, required: true },
  selectedKey: { type: String, default: null },
  progress: { type: Object, default: null },
  basePath: { type: String, default: '' },
  nextLabel: { type: String, default: 'บันทึก · ถัดไป' },
  prevLabel: { type: String, default: 'ก่อนหน้า' },
  listTitle: { type: String, default: '' },
  hideFooter: { type: Boolean, default: false },
  /** ป้ายปุ่มที่ข้อสุดท้าย · ส่ง '' เพื่อซ่อนปุ่ม (หน้าดูอย่างเดียว) */
  lastLabel: { type: String, default: 'บันทึก' },
})
const emit = defineEmits(['navigate', 'prev', 'next'])
const { isMobile } = useBreakpoint()

const selected = computed(() => props.groups.flatMap((g) => g.items).find((i) => i.key === props.selectedKey) || null)
const hasPrev = computed(() => Boolean(neighborKey(props.groups, props.selectedKey, -1)))
const hasNext = computed(() => Boolean(neighborKey(props.groups, props.selectedKey, 1)))
const showList = computed(() => !isMobile.value || !props.selectedKey)
const showDetail = computed(() => Boolean(selected.value) && (!isMobile.value || props.selectedKey))
const percent = computed(() => (props.progress?.total ? Math.round((props.progress.done / props.progress.total) * 100) : 0))

const ICONS = {
  empty: { icon: IconCircle, color: 'var(--text-3)', label: 'ยังไม่กรอก' },
  editing: { icon: IconPencil, color: 'var(--brand-600)', label: 'กำลังแก้ไข' },
  done: { icon: IconCircleCheck, color: 'var(--success-700)', label: 'ครบแล้ว' },
  error: { icon: IconAlertCircle, color: 'var(--brand-700)', label: 'มีข้อผิดพลาด' },
  missing_evidence: { icon: IconAlertTriangle, color: 'var(--warning-700)', label: 'ยังไม่มีหลักฐานที่ต้องแนบ' },
  locked: { icon: IconLock, color: 'var(--text-3)', label: 'ยังไม่เปิด' },
}
const doneIn = (g) => g.items.filter((i) => i.status === 'done').length
const countable = (g) => g.items.filter((i) => i.countable !== false).length
</script>

<template>
  <div class="md-grid" :class="{ mobile: isMobile }">
    <aside v-if="showList" data-test="md-list" class="md-list card" :aria-label="listTitle || 'รายการ'">
      <div v-if="progress" class="p-4" style="border-bottom: 1px solid var(--line)">
        <p class="text-sm font-semibold num">{{ progress.label }} {{ progress.done }} / {{ progress.total }}</p>
        <div class="mt-2 rounded-full overflow-hidden" style="height: 6px; background: var(--surface-2)" role="progressbar" :aria-valuenow="progress.done" aria-valuemin="0" :aria-valuemax="progress.total" :aria-label="progress.label">
          <div class="h-full" :style="{ width: `${percent}%`, background: 'var(--brand-600)' }" />
        </div>
      </div>
      <nav>
        <section v-for="g in groups" :key="g.key">
          <h2 class="group-title">
            <span>{{ g.label }}</span>
            <span v-if="g.showCount !== false && countable(g) > 1" class="num font-normal text-2">{{ doneIn(g) }} / {{ countable(g) }}</span>
          </h2>
          <ul class="m-0 p-0 list-none">
            <li v-for="item in g.items" :key="item.key">
              <button type="button" data-test="md-item" class="md-item" :class="{ active: item.key === selectedKey }" :aria-current="item.key === selectedKey ? 'true' : undefined" @click="emit('navigate', item.key)">
                <component :is="(item.key === selectedKey && item.status !== 'done' ? ICONS.editing : ICONS[item.status] || ICONS.empty).icon" :size="18" class="shrink-0 mt-0.5" :style="{ color: (item.key === selectedKey && item.status !== 'done' ? ICONS.editing : ICONS[item.status] || ICONS.empty).color }" aria-hidden="true" />
                <span class="flex-1 min-w-0 text-left">
                  <span class="block">{{ item.label }}</span>
                  <span v-if="item.meta" class="block text-xs text-2">{{ item.meta }}</span>
                </span>
                <span class="sr-only">{{ (ICONS[item.status] || ICONS.empty).label }}</span>
                <IconChevronRight v-if="isMobile" :size="18" class="shrink-0 text-3" aria-hidden="true" />
              </button>
            </li>
          </ul>
        </section>
      </nav>
      <slot name="list-footer" />
    </aside>

    <section v-if="showDetail" class="md-detail min-w-0">
      <button v-if="isMobile" type="button" data-test="md-back" class="inline-flex items-center gap-1 mb-3 text-sm" style="min-height: 44px; color: var(--info-700)" @click="emit('navigate', null)">
        <IconArrowLeft :size="18" aria-hidden="true" />กลับไปรายการ
      </button>
      <slot name="detail" :item="selected" />
      <div v-if="!hideFooter" class="md-footer">
        <button type="button" data-test="md-prev" class="foot-btn" :disabled="!hasPrev" @click="emit('prev')">
          <IconChevronLeft :size="18" aria-hidden="true" />{{ prevLabel }}
        </button>
        <button v-if="hasNext || lastLabel" type="button" data-test="md-next" class="foot-btn primary" @click="emit('next')">
          {{ hasNext ? nextLabel : lastLabel }}<IconChevronRight v-if="hasNext" :size="18" aria-hidden="true" />
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.md-grid { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 20px; align-items: start; }
.md-grid.mobile { grid-template-columns: minmax(0, 1fr); }
@media (max-width: 1023px) { .md-grid:not(.mobile) { grid-template-columns: 250px minmax(0, 1fr); } }
.md-list { position: sticky; top: 80px; max-height: calc(100vh - 100px); overflow-y: auto; }
.mobile .md-list { position: static; max-height: none; }
.group-title { display: flex; justify-content: space-between; gap: 8px; font-size: var(--fs-12); font-weight: 600; color: var(--text-2); padding: 12px 16px 4px; }
.md-item { display: flex; align-items: flex-start; gap: 10px; width: 100%; min-height: 44px; padding: 10px 16px; font-size: var(--fs-14); line-height: 1.4; color: var(--ink); border-left: 3px solid transparent; }
.md-item:hover { background: var(--surface-2); }
.md-item.active { background: var(--brand-50); color: var(--brand-700); font-weight: 600; border-left-color: var(--brand-600); }
.md-footer { position: sticky; bottom: 0; display: flex; justify-content: space-between; gap: 12px; margin-top: 20px; padding: 12px 0; background: linear-gradient(to top, #fff 70%, rgba(255,255,255,0)); }
.mobile .md-footer { bottom: calc(60px + env(safe-area-inset-bottom)); }
.foot-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 16px; border-radius: var(--radius-control); border: 1px solid var(--line-strong); background: #fff; font-weight: 500; }
.foot-btn:disabled { opacity: 0.4; }
.foot-btn.primary { background: var(--brand-600); border-color: var(--brand-600); color: #fff; }
.foot-btn.primary:hover { background: var(--brand-700); }
</style>
