import { POLICY } from '@/config/policy'
import { ApiError } from '../errors'

let latency = POLICY.mockLatencyMs
let failureRate = 0

if (typeof window !== 'undefined') {
  const m = /[?&]mockFail=([0-9.]+)/.exec(window.location?.href || '')
  if (m) failureRate = Math.min(1, Number(m[1]) || 0)
}

export function setMockLatency(ms) { latency = ms }
export function setMockFailureRate(rate) { failureRate = rate }

function pickDelay() {
  if (Array.isArray(latency)) {
    const [min, max] = latency
    return min + Math.random() * (max - min)
  }
  return latency || 0
}

/** ห่อฟังก์ชันให้หน่วงเวลาเหมือนเรียกเครือข่าย และสุ่มผิดพลาดได้เมื่อเปิดสวิตช์ */
export function withLatency(fn) {
  return async (...args) => {
    const ms = pickDelay()
    if (ms > 0) await new Promise((r) => setTimeout(r, ms))
    if (failureRate > 0 && Math.random() < failureRate) {
      throw new ApiError('NETWORK', 'เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง')
    }
    return fn(...args)
  }
}
