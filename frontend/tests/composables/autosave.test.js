import { test, expect, vi, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { useAutosave } from '@/composables/useAutosave'
import { useSubmitOnce } from '@/composables/useSubmitOnce'

afterEach(() => vi.useRealTimers())

test('debounces to one save with the latest payload', async () => {
  vi.useFakeTimers()
  const save = vi.fn(async () => true)
  let a
  mount(defineComponent({ setup() { a = useAutosave(save, { delay: 1000 }); return () => h('div') } }))
  a.schedule(1)
  vi.advanceTimersByTime(500)
  a.schedule(2)
  vi.advanceTimersByTime(999)
  expect(save).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  await flushPromises()
  expect(save).toHaveBeenCalledTimes(1)
  expect(save).toHaveBeenCalledWith(2)
  expect(a.state.value).toBe('saved')
  expect(a.savedAt.value).toBeTruthy()
})

test('flush on route leave saves pending payload before navigating', async () => {
  const save = vi.fn(async () => true)
  let a
  const Page = defineComponent({ setup() { a = useAutosave(save, { delay: 60000 }); return () => h('div', 'a') } })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/a', component: Page }, { path: '/b', component: { render: () => h('p', 'b') } }] })
  router.push('/a')
  await router.isReady()
  mount({ render: () => h(RouterView) }, { global: { plugins: [router] } })
  await flushPromises()
  a.schedule({ x: 1 })
  await router.push('/b')
  expect(save).toHaveBeenCalledWith({ x: 1 })
  expect(router.currentRoute.value.path).toBe('/b')
})

test('error state when save rejects', async () => {
  vi.useFakeTimers()
  let a
  mount(defineComponent({ setup() { a = useAutosave(async () => { throw new Error('x') }, { delay: 10 }); return () => h('div') } }))
  a.schedule(1)
  vi.advanceTimersByTime(10)
  await flushPromises()
  expect(a.state.value).toBe('error')
})

test('submitOnce ignores a second call while pending', async () => {
  let resolve
  const fn = vi.fn(() => new Promise((r) => { resolve = r }))
  const s = useSubmitOnce(fn)
  const p1 = s.run()
  const p2 = s.run()
  expect(s.pending.value).toBe(true)
  expect(fn).toHaveBeenCalledTimes(1)
  resolve('ok')
  await expect(p1).resolves.toBe('ok')
  await expect(p2).resolves.toBe('ok')
  expect(s.pending.value).toBe(false)
  const p3 = s.run()
  expect(fn).toHaveBeenCalledTimes(2)
  resolve('ok2')
  await expect(p3).resolves.toBe('ok2')
})

const mountAutosave = (save, delay = 60000) => {
  let a
  const w = mount(defineComponent({ setup() { a = useAutosave(save, { delay }); return () => h('div') } }))
  return { a, w }
}

test('[final review] switching the tab to the background saves at once', async () => {
  const save = vi.fn(async () => true)
  const { a } = mountAutosave(save)
  a.schedule('typed')
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
  document.dispatchEvent(new Event('visibilitychange'))
  await flushPromises()
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
  expect(save).toHaveBeenCalledWith('typed')
})

test('[final review] pagehide saves at once', async () => {
  const save = vi.fn(async () => true)
  const { a } = mountAutosave(save)
  a.schedule('typed')
  window.dispatchEvent(new Event('pagehide'))
  await flushPromises()
  expect(save).toHaveBeenCalledWith('typed')
})

test('[final review] a failed save is kept and retried on the next flush', async () => {
  const save = vi.fn().mockRejectedValueOnce(new Error('net')).mockResolvedValue(true)
  const { a } = mountAutosave(save)
  a.schedule('typed')
  await a.flush()
  expect(a.state.value).toBe('error')
  await a.flush()
  expect(save).toHaveBeenCalledTimes(2)
  expect(save).toHaveBeenLastCalledWith('typed')
  expect(a.state.value).toBe('saved')
})

test('[final review] saves run in order so an older payload never lands last', async () => {
  const landed = []
  let release
  const save = vi.fn((p) => (p === 'old' ? new Promise((r) => { release = () => { landed.push(p); r() } }) : (landed.push(p), Promise.resolve())))
  const { a } = mountAutosave(save)
  a.schedule('old')
  const first = a.flush()
  a.schedule('new')
  const second = a.flush()
  await flushPromises()
  release()
  await first
  await second
  expect(landed).toEqual(['old', 'new'])
})

test('[final review] leaving the page with unsaved typing asks the browser to warn', async () => {
  const save = vi.fn(() => new Promise(() => {}))
  const { a } = mountAutosave(save)
  a.schedule('typed')
  const e = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(e)
  expect(e.defaultPrevented).toBe(true)
})

test('[final review] leaving the route is held once when the save fails, then allowed', async () => {
  const save = vi.fn(async () => { throw new Error('net') })
  let a
  const Page = defineComponent({ setup() { a = useAutosave(save, { delay: 60000 }); return () => h('div', 'a') } })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/a', component: Page }, { path: '/b', component: { render: () => h('p', 'b') } }] })
  router.push('/a')
  await router.isReady()
  mount({ render: () => h(RouterView) }, { global: { plugins: [router] } })
  await flushPromises()
  a.schedule('typed')
  await router.push('/b')
  expect(router.currentRoute.value.path).toBe('/a')
  expect(a.state.value).toBe('error')
  await router.push('/b')
  expect(router.currentRoute.value.path).toBe('/b')
})
