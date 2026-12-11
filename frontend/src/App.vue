<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import AppShell from '@/layouts/AppShell.vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import PublicLayout from '@/layouts/PublicLayout.vue'

const route = useRoute()
const layouts = { app: AppShell, auth: AuthLayout, public: PublicLayout }
const layout = computed(() => layouts[route.meta.layout] || AppShell)
</script>

<template>
  <component :is="layout">
    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" :key="route.name" />
      </Transition>
    </RouterView>
  </component>
  <Toast position="top-center" />
  <ConfirmDialog />
</template>
