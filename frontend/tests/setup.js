import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach } from 'vitest'

// matchMedia ปลอม: กำหนดผลลัพธ์ตาม query ที่ระบุ ที่ไม่ได้ระบุถือว่า false
export function mockMatchMedia(map = {}) {
  window.matchMedia = (query) => ({
    matches: Boolean(map[query]),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() { return false },
  })
}

// jsdom ไม่มี scrollTo (router scrollBehavior เรียกใช้)
window.scrollTo = () => {}
// jsdom ไม่มี canvas จริง: คืน null ให้คอมโพเนนต์ใช้ทางสำรอง
HTMLCanvasElement.prototype.getContext = () => null

beforeEach(() => {
  mockMatchMedia({})
  try { window.localStorage.clear() } catch { /* ไม่มี storage */ }
  try { window.sessionStorage.clear() } catch { /* ไม่มี storage */ }
})

afterEach(() => {
  document.body.innerHTML = ''
})

// ถอดคอมโพเนนต์ของแต่ละเทสต์ก่อนล้าง body (hook หลังลงทะเบียนทีหลังจึงรันก่อน)
// event bus ของ PrimeVue ConfirmDialog/Toast เป็นของทั้งโมดูล ถ้าไม่ถอด แอปเก่าจะรับ event ไปด้วย
enableAutoUnmount(afterEach)

// storage ในหน่วยความจำสำหรับเทสต์ชั้นข้อมูล
export function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
    removeItem: (k) => { delete data[k] },
    clear: () => { for (const k of Object.keys(data)) delete data[k] },
    _data: data,
  }
}

// storage ที่โยน error ทุกครั้ง (เหมือน Safari โหมดส่วนตัว / พื้นที่เต็ม)
export function throwingStorage() {
  const boom = () => { throw new Error('QuotaExceededError') }
  return { getItem: boom, setItem: boom, removeItem: boom, clear: boom }
}
