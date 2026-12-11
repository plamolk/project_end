import AOS from 'aos'
import 'aos/dist/aos.css'

// ใช้แบบพอดี: fade-up อย่างเดียว เล่นครั้งเดียว (สเปก 5.5)
export const AOS_OPTIONS = Object.freeze({ once: true, duration: 300, offset: 24, easing: 'ease-out' })

export function shouldReduceMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function initAos() {
  AOS.init({ ...AOS_OPTIONS, disable: shouldReduceMotion })
}

export function refreshAos() {
  if (shouldReduceMotion()) return
  // รอให้ DOM ของหน้าใหม่ render ก่อน
  setTimeout(() => AOS.refreshHard(), 0)
}
