<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { navFor } from '@/router/nav'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits(['navigate'])
const auth = useAuthStore()
const route = useRoute()
const items = computed(() => navFor(auth.currentRole))

function isActive(to) {
  const [path, query] = to.split('?')
  if (query) return route.fullPath === to
  if (route.query.status && path === '/evaluate') return false
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <nav aria-label="เมนูหลัก" class="py-3">
    <ul class="m-0 p-0 list-none flex flex-col gap-1 px-2">
      <template v-for="item in items" :key="item.label">
        <li v-if="item.children" class="mt-4">
          <p class="px-3 pb-1 text-xs text-2 font-medium">{{ item.label }}</p>
          <ul class="m-0 p-0 list-none flex flex-col gap-1">
            <li v-for="c in item.children" :key="c.to">
              <RouterLink :to="c.to" class="nav-link" :class="{ active: isActive(c.to) }" :aria-current="isActive(c.to) ? 'page' : undefined" @click="emit('navigate')">
                <component :is="c.icon" :size="20" aria-hidden="true" />
                <span>{{ c.label }}</span>
              </RouterLink>
            </li>
          </ul>
        </li>
        <li v-else>
          <RouterLink :to="item.to" class="nav-link" :class="{ active: isActive(item.to) }" :aria-current="isActive(item.to) ? 'page' : undefined" @click="emit('navigate')">
            <component :is="item.icon" :size="20" aria-hidden="true" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </li>
      </template>
    </ul>
  </nav>
</template>

<style scoped>
.nav-link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 8px 12px;
  border-radius: var(--radius-control);
  color: var(--ink);
  text-decoration: none;
  font-size: var(--fs-14);
  line-height: 1.35;
}
.nav-link:hover { background: var(--surface-2); }
.nav-link.active { background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
</style>
