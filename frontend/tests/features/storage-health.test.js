import { test, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountPage } from '../helpers/mountPage'
import { mockMatchMedia, memoryStorage } from '../setup'
import { useAuthStore } from '@/stores/auth'
import { fitWithin, shrinkImage } from '@/utils/images'

beforeEach(() => mockMatchMedia({ '(min-width: 1024px)': true }))

// เขียนได้ตอนแรก แล้วเต็ม (เหมือนแนบรูปใหญ่จนเกินโควตาของเบราว์เซอร์)
function fillingStorage() {
  const s = memoryStorage()
  let full = false
  return { ...s, setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); s.setItem(k, v) }, fill: () => { full = true } }
}

test('[final review] a banner warns when the browser can no longer keep changes', async () => {
  const storage = fillingStorage()
  const { wrapper, db } = await mountPage({ route: '/me/rounds', accountKey: 'teacher-a', storage })
  await flushPromises()
  expect(wrapper.find('[data-test=storage-warning]').exists()).toBe(false)
  storage.fill()
  db.update('users', 'u-t01', { phone: '080-000-0000' })
  await flushPromises()
  expect(wrapper.find('[data-test=storage-warning]').text()).toContain('เบราว์เซอร์นี้เก็บข้อมูลเพิ่มไม่ได้')
})

test('[final review] the saved session never carries the avatar or signature image', async () => {
  await mountPage({ route: '/me/profile', accountKey: 'teacher-a' })
  const auth = useAuthStore()
  auth.setUser({ ...auth.user, avatarUrl: 'data:image/png;base64,' + 'A'.repeat(5000), signatureUrl: 'data:image/png;base64,BBBB' })
  const raw = window.localStorage.getItem('bncc-pa-session-v1')
  expect(raw).not.toContain('data:image')
  expect(auth.user.avatarUrl).toContain('data:image')
})

test('[final review] fitWithin keeps the aspect ratio inside the box', () => {
  expect(fitWithin(2000, 1000, 600, 200)).toEqual({ width: 400, height: 200 })
  expect(fitWithin(100, 50, 600, 200)).toEqual({ width: 100, height: 50 })
  expect(fitWithin(3000, 4000, 256, 256)).toEqual({ width: 192, height: 256 })
})

test('[final review] shrinkImage falls back to the original when the browser cannot draw', async () => {
  const file = new File(['abc'], 'sig.png', { type: 'image/png' })
  const out = await shrinkImage(file, { maxWidth: 600, maxHeight: 200 })
  expect(out.startsWith('data:image/png;base64,')).toBe(true)
})
