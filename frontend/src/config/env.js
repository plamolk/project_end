const raw = import.meta.env || {}

export const env = Object.freeze({
  apiMode: raw.VITE_API_MODE === 'http' ? 'http' : 'mock',
  routerMode: raw.VITE_ROUTER_MODE === 'history' ? 'history' : 'hash',
  apiBaseUrl: raw.VITE_API_BASE_URL || '/api',
})
