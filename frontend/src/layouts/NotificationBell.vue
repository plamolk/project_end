<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconBell } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useClickOutside } from '@/composables/useClickOutside'
import { formatThaiDate } from '@/utils/format'

const auth = useAuthStore()
const router = useRouter()
const open = ref(false)
const items = ref([])
const root = ref(null)

const unread = computed(() => items.value.filter((n) => !n.read).length)
const label = computed(() => (unread.value ? `การแจ้งเตือน ${unread.value} รายการใหม่` : 'การแจ้งเตือน'))

async function load() {
  if (!auth.user) return
  try { items.value = await api.notifications.list(auth.user.id) } catch { items.value = [] }
}

async function go(n) {
  open.value = false
  if (!n.read) {
    n.read = true
    try { await api.notifications.markRead(n.id) } catch { /* ไม่เป็นไร */ }
  }
  router.push(n.to)
}

async function readAll() {
  items.value.forEach((n) => { n.read = true })
  try { await api.notifications.markAllRead(auth.user.id) } catch { /* ไม่เป็นไร */ }
}

useClickOutside(root, () => { open.value = false })
onMounted(load)
</script>

<template>
  <div ref="root" class="relative">
    <button type="button" data-test="bell" class="relative inline-flex items-center justify-center rounded-md hover:bg-[var(--surface-2)]" style="width: 44px; height: 44px" :aria-label="label" :aria-expanded="open" @click="open = !open">
      <IconBell :size="22" aria-hidden="true" />
      <span v-if="unread" class="absolute rounded-full" style="top: 10px; right: 11px; width: 8px; height: 8px; background: var(--brand-600)" aria-hidden="true" />
    </button>
    <div v-if="open" class="absolute right-0 mt-1 z-50 card shadow-lg" style="width: min(360px, calc(100vw - 24px))" role="dialog" aria-label="การแจ้งเตือน">
      <div class="flex items-center justify-between px-4 py-3" style="border-bottom: 1px solid var(--line)">
        <span class="font-semibold">การแจ้งเตือน</span>
        <button v-if="unread" type="button" class="text-sm underline" style="color: var(--info-700); min-height: 44px" @click="readAll">อ่านทั้งหมด</button>
      </div>
      <p v-if="!items.length" class="px-4 py-6 text-2 text-sm">ยังไม่มีการแจ้งเตือน</p>
      <ul v-else class="max-h-96 overflow-auto m-0 p-0 list-none">
        <li v-for="n in items" :key="n.id">
          <button type="button" class="w-full text-left px-4 py-3 flex gap-3 hover:bg-[var(--surface-2)]" style="border-bottom: 1px solid var(--line)" @click="go(n)">
            <span class="mt-2 rounded-full shrink-0" :style="{ width: '8px', height: '8px', background: n.read ? 'transparent' : 'var(--brand-600)' }" aria-hidden="true" />
            <span>
              <span class="block text-sm" :class="n.read ? 'text-2' : ''">{{ n.text }}</span>
              <span class="block text-xs text-3 mt-1">{{ formatThaiDate(n.createdAt) }}</span>
              <span v-if="!n.read" class="sr-only">ยังไม่อ่าน</span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
