<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { IconSearch } from '@tabler/icons-vue'
import api from '@/api'
import { ROLE_LABELS } from '@/constants/labels'
import PageHeader from '@/components/PageHeader.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import AccountResetActions from './accounts/AccountResetActions.vue'

const state = ref('loading')
const rows = ref([])
const q = ref('')
let seq = 0

async function load() {
  const mine = ++seq
  if (!rows.value.length) state.value = 'loading'
  try {
    const list = await api.auth.listAccounts({ q: q.value })
    if (mine !== seq) return
    rows.value = list
    state.value = 'ready'
  } catch {
    if (mine === seq) state.value = 'error'
  }
}
onMounted(load)
watch(q, load)

function chips(a) {
  const out = []
  if (a.status === 'disabled') out.push({ text: 'ปิดแล้ว', tone: 'muted' })
  if (!a.hasPassword) out.push({ text: 'ยังไม่มีรหัสผ่าน', tone: 'warn' })
  else if (a.mustChangePassword) out.push({ text: 'รอตั้งรหัสผ่านใหม่', tone: 'warn' })
  if (a.locked) out.push({ text: 'ถูกล็อกชั่วคราว', tone: 'danger' })
  out.push(a.twoFactorEnabled ? { text: 'เปิดใช้ 2FA แล้ว', tone: 'ok' } : { text: 'ยังไม่ได้ตั้ง 2FA', tone: 'warn' })
  return out
}
const count = computed(() => rows.value.length)
</script>

<template>
  <div>
    <PageHeader title="บัญชีผู้ใช้และรหัสผ่าน" subtitle="ใช้เมื่อครูลืมรหัสผ่านหรือเปลี่ยนโทรศัพท์ · ทุกครั้งที่รีเซ็ตมีบันทึกประวัติ" />
    <label class="search mb-4">
      <IconSearch :size="18" class="text-3" aria-hidden="true" />
      <span class="sr-only">ค้นหาชื่อหรือชื่อผู้ใช้</span>
      <input v-model="q" data-test="account-search" type="search" class="flex-1 min-w-0 bg-transparent outline-none" placeholder="ค้นหาชื่อหรือชื่อผู้ใช้" />
    </label>

    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <EmptyState v-else-if="!count" title="ไม่พบบัญชีที่ค้นหา" />
    <ul v-else class="list card" aria-label="บัญชีผู้ใช้">
      <li v-for="a in rows" :key="a.id" :data-test="`account-${a.id}`" class="row">
        <div class="min-w-0 flex-1">
          <p class="font-medium">{{ a.name }} <span class="text-sm text-2 num">{{ a.username }}</span></p>
          <p class="text-xs text-2">{{ a.roles.map((r) => ROLE_LABELS[r]).join(' · ') }}<template v-if="a.departmentName"> · {{ a.departmentName }}</template></p>
          <p class="flex flex-wrap gap-1 mt-1">
            <span v-for="c in chips(a)" :key="c.text" class="chip" :class="c.tone">{{ c.text }}</span>
          </p>
        </div>
        <AccountResetActions :account="a" @changed="load" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.search { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; max-width: 420px; }
.search:focus-within { outline: 2px solid var(--ink); outline-offset: 1px; }
.list { list-style: none; margin: 0; padding: 0; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 16px; border-top: 1px solid var(--line); }
.row:first-child { border-top: 0; }
.chip { font-size: var(--fs-12); padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface-2); }
.chip.ok { background: var(--success-50); color: var(--success-700); border-color: transparent; }
.chip.warn { background: var(--warning-50); color: var(--warning-700); border-color: transparent; }
.chip.danger { background: var(--brand-50); color: var(--brand-700); border-color: transparent; }
.chip.muted { color: var(--text-2); }
</style>
