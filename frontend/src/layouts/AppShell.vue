<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { IconDatabaseOff } from '@tabler/icons-vue'
import api from '@/api'
import { useRoute } from 'vue-router'
import Drawer from 'primevue/drawer'
import TopBar from './TopBar.vue'
import SideNav from './SideNav.vue'
import BottomNav from './BottomNav.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { bottomNavFor } from '@/router/nav'

const { isMobile, isDesktop } = useBreakpoint()
const auth = useAuthStore()
const ui = useUiStore()
const route = useRoute()
const hasBottomNav = computed(() => isMobile.value && bottomNavFor(auth.currentRole).length > 0)

watch(() => route.fullPath, () => ui.closeDrawer())

// พื้นที่เก็บของเบราว์เซอร์เต็มหรือใช้ไม่ได้ → บอกผู้ใช้ตรงๆ ว่าการแก้จะหายเมื่อรีเฟรช
const storageOk = ref(api.auth.isStoragePersistent())
const stop = api.auth.onDataChange(() => { storageOk.value = api.auth.isStoragePersistent() })
onBeforeUnmount(stop)
</script>

<template>
  <div class="min-h-screen flex flex-col bg-white">
    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-2">ข้ามไปที่เนื้อหา</a>
    <TopBar :show-menu-button="!isDesktop && !hasBottomNav" />
    <div class="flex flex-1 min-h-0">
      <aside v-if="isDesktop" data-test="side-nav" class="shrink-0 sticky self-start overflow-y-auto" style="width: var(--sidebar-w); top: 65px; height: calc(100vh - 65px); border-right: 1px solid var(--line)">
        <SideNav />
      </aside>
      <Drawer v-else v-model:visible="ui.drawerOpen" header="เมนู" class="!w-72">
        <SideNav @navigate="ui.closeDrawer()" />
      </Drawer>
      <main id="main" class="flex-1 min-w-0 px-4 md:px-6 lg:px-8 py-5 md:py-6" :class="hasBottomNav ? 'pb-28' : ''">
        <div class="mx-auto w-full" style="max-width: var(--content-max)">
          <p v-if="!storageOk" data-test="storage-warning" class="flex items-start gap-2 text-sm rounded-md px-4 py-3 mb-4" style="background: var(--warning-50); color: var(--warning-700); border: 1px solid #F1DDAF" role="alert">
            <IconDatabaseOff :size="18" class="shrink-0 mt-0.5" aria-hidden="true" />
            เบราว์เซอร์นี้เก็บข้อมูลเพิ่มไม่ได้ ข้อมูลที่แก้หลังจากนี้จะหายเมื่อรีเฟรช ลบรูปที่ไม่ใช้ หรือกด "รีเซ็ตข้อมูลตัวอย่าง" ในเมนูผู้ใช้เพื่อเริ่มใหม่
          </p>
          <slot />
        </div>
      </main>
    </div>
    <BottomNav v-if="hasBottomNav" />
  </div>
</template>
