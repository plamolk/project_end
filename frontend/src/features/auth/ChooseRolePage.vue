<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconChalkboard, IconClipboardCheck, IconUsersGroup, IconSettings, IconChevronRight } from '@tabler/icons-vue'
import api from '@/api'
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from '@/constants/labels'
import { useAuthStore } from '@/stores/auth'
import { safeRedirect } from '@/utils/redirect'
import AuthCard from './AuthCard.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const counts = ref({})
const ORDER = ['teacher', 'evaluator', 'hr', 'admin']
const ICONS = { teacher: IconChalkboard, evaluator: IconClipboardCheck, hr: IconUsersGroup, admin: IconSettings }
const roles = computed(() => ORDER.filter((r) => auth.roles.includes(r)))

onMounted(async () => {
  try { counts.value = await api.auth.pendingCounts(auth.user.id) } catch { counts.value = {} }
})

function pendingText(role) {
  const n = counts.value[role]
  if (!n) return ''
  if (role === 'evaluator') return `ครูที่รอให้คะแนน ${n} คน`
  if (role === 'teacher') return 'มีขั้นตอนที่ต้องทำในรอบนี้'
  return `งานค้าง ${n} รายการ`
}

function choose(role) {
  auth.chooseRole(role)
  router.push(safeRedirect(route.query.redirect) || auth.homePath)
}
</script>

<template>
  <AuthCard title="เลือกบทบาท">
    <p class="text-2 mb-4">บัญชี {{ auth.user?.name }} มีมากกว่า 1 บทบาท เลือกบทบาทที่จะใช้ตอนนี้ สลับได้ภายหลังจากเมนูผู้ใช้</p>
    <ul class="m-0 p-0 list-none flex flex-col gap-3">
      <li v-for="r in roles" :key="r">
        <button type="button" :data-test="`role-${r}`" class="role-card" @click="choose(r)">
          <component :is="ICONS[r]" :size="26" class="shrink-0" style="color: var(--brand-600)" aria-hidden="true" />
          <span class="flex-1 min-w-0 text-left">
            <span class="flex items-center gap-2 font-semibold">{{ ROLE_LABELS[r] }}
              <span v-if="auth.lastRole === r" class="tag">ใช้ครั้งล่าสุด</span>
            </span>
            <span class="block text-sm text-2">{{ ROLE_DESCRIPTIONS[r] }}</span>
            <span v-if="pendingText(r)" class="block text-sm font-medium mt-1" style="color: var(--warning-700)">{{ pendingText(r) }}</span>
          </span>
          <IconChevronRight :size="20" class="shrink-0 text-3" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </AuthCard>
</template>

<style scoped>
.role-card { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 72px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-card); background: #fff; }
.role-card:hover { border-color: var(--brand-600); background: var(--brand-50); }
.tag { font-size: var(--fs-12); font-weight: 500; padding: 0 8px; border-radius: 999px; background: var(--surface-2); color: var(--text-2); }
</style>
