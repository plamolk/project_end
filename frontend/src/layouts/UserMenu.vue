<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { IconChevronDown, IconUser, IconSwitchHorizontal, IconRefresh, IconLogout } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABELS } from '@/constants/labels'
import { env } from '@/config/env'
import { useClickOutside } from '@/composables/useClickOutside'

const auth = useAuthStore()
const router = useRouter()
const confirm = useConfirm()
const toast = useToast()
const open = ref(false)
const root = ref(null)
const otherRoles = computed(() => auth.roles.filter((r) => r !== auth.currentRole))
const initial = computed(() => (auth.user?.name || '').replace('ครูสมมติ ', '').slice(0, 2))

useClickOutside(root, () => { open.value = false })

function switchRole(role) {
  open.value = false
  auth.chooseRole(role)
  router.push(auth.homePath)
}

function resetDemo() {
  open.value = false
  confirm.require({
    header: 'รีเซ็ตข้อมูลตัวอย่าง',
    message: 'ข้อมูลที่แก้ไขในเบราว์เซอร์นี้จะกลับเป็นค่าเริ่มต้นทั้งหมด และออกจากระบบ',
    acceptLabel: 'รีเซ็ต',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: async () => {
      await router.push('/login')
      await api.auth.resetDemoData()
      auth.logout()
      toast.add({ severity: 'success', summary: 'รีเซ็ตข้อมูลตัวอย่างแล้ว', life: 3000 })
    },
  })
}

/** ไปหน้าเข้าสู่ระบบก่อน ให้หน้าที่เปิดอยู่บันทึกที่ค้างด้วยบัญชีเดิม แล้วจึงออกจากระบบ */
async function logout() {
  open.value = false
  await router.push('/login')
  if (router.currentRoute.value.path === '/login') auth.logout()
}
</script>

<template>
  <div ref="root" class="relative">
    <button type="button" data-test="user-menu" class="inline-flex items-center gap-2 rounded-md px-2 hover:bg-[var(--surface-2)]" style="min-height: 44px" :aria-expanded="open" aria-haspopup="menu" @click="open = !open">
      <span class="inline-flex items-center justify-center rounded-full text-sm font-semibold" style="width: 32px; height: 32px; background: var(--surface-2); border: 1px solid var(--line)" aria-hidden="true">{{ initial }}</span>
      <span class="hidden sm:flex flex-col items-start leading-tight text-left">
        <span class="text-sm font-medium">{{ auth.user?.name }}</span>
        <span class="text-xs text-2">บทบาท: {{ ROLE_LABELS[auth.currentRole] }}</span>
      </span>
      <IconChevronDown :size="16" aria-hidden="true" />
      <span class="sr-only">เมนูผู้ใช้</span>
    </button>
    <div v-if="open" class="absolute right-0 mt-1 z-50 card shadow-lg py-1" style="min-width: 240px" role="menu">
      <p class="px-4 py-2 text-xs text-2 sm:hidden">{{ auth.user?.name }} · {{ ROLE_LABELS[auth.currentRole] }}</p>
      <RouterLink to="/me/profile" role="menuitem" class="flex items-center gap-3 px-4 no-underline hover:bg-[var(--surface-2)]" style="min-height: 44px; color: var(--ink)" @click="open = false">
        <IconUser :size="18" aria-hidden="true" />โปรไฟล์ของฉัน
      </RouterLink>
      <button v-for="r in otherRoles" :key="r" type="button" role="menuitem" class="w-full flex items-center gap-3 px-4 text-left hover:bg-[var(--surface-2)]" style="min-height: 44px" @click="switchRole(r)">
        <IconSwitchHorizontal :size="18" aria-hidden="true" />สลับเป็นบทบาท{{ ROLE_LABELS[r] }}
      </button>
      <button v-if="env.apiMode === 'mock'" type="button" role="menuitem" class="w-full flex items-center gap-3 px-4 text-left hover:bg-[var(--surface-2)]" style="min-height: 44px" @click="resetDemo">
        <IconRefresh :size="18" aria-hidden="true" />รีเซ็ตข้อมูลตัวอย่าง
      </button>
      <button type="button" role="menuitem" class="w-full flex items-center gap-3 px-4 text-left hover:bg-[var(--surface-2)]" style="min-height: 44px; border-top: 1px solid var(--line)" @click="logout">
        <IconLogout :size="18" aria-hidden="true" />ออกจากระบบ
      </button>
    </div>
  </div>
</template>
