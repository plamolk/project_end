import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { resolveAccess } from './access'
import { useAuthStore } from '@/stores/auth'
import { SYSTEM_NAME } from '@/constants/labels'
import { env } from '@/config/env'

export function createAppRouter(history = env.routerMode === 'history' ? createWebHistory() : createWebHashHistory()) {
  const router = createRouter({
    history,
    routes,
    scrollBehavior: (to, from, saved) => saved || (to.name === from.name ? undefined : { top: 0 }),
  })
  router.beforeEach((to) => {
    const auth = useAuthStore()
    const decision = resolveAccess(to, auth)
    if (decision.redirect && decision.redirect !== to.fullPath) return decision.redirect
    return true
  })
  router.afterEach((to) => {
    if (typeof document !== 'undefined') document.title = `${to.meta.title || ''} · ${SYSTEM_NAME}`
  })
  return router
}
