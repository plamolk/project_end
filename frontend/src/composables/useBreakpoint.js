import { onBeforeUnmount, onMounted, ref } from 'vue'

const QUERIES = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
}

function match(q) {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(q).matches : false
}

/** ขนาดจอแบบ reactive: มือถือ < 768 · แท็บเล็ต 768–1023 · คอม ≥ 1024 */
export function useBreakpoint() {
  const isMobile = ref(match(QUERIES.mobile))
  const isTablet = ref(match(QUERIES.tablet))
  const isDesktop = ref(match(QUERIES.desktop))
  const update = () => {
    isMobile.value = match(QUERIES.mobile)
    isTablet.value = match(QUERIES.tablet)
    isDesktop.value = match(QUERIES.desktop)
  }
  onMounted(() => window.addEventListener('resize', update))
  onBeforeUnmount(() => window.removeEventListener('resize', update))
  return { isMobile, isTablet, isDesktop }
}
