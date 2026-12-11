import { getCurrentInstance, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { POLICY } from '@/config/policy'

/**
 * บันทึกอัตโนมัติเมื่อหยุดพิมพ์ · schedule ซ้ำภายใน delay รวมเป็นครั้งเดียวด้วยข้อมูลล่าสุด
 * - ออกจากหน้า เปลี่ยนพารามิเตอร์ของ route สลับแอป/แท็บ หรือปิดหน้า แล้วบันทึกที่ค้างทันที
 * - บันทึกไม่สำเร็จ เก็บข้อมูลไว้ลองใหม่ครั้งถัดไป และกันการออกจากหน้าไว้ 1 ครั้งให้ผู้ใช้เห็นก่อน
 * - บันทึกทีละครั้งตามลำดับ ข้อมูลเก่าไม่ทับข้อมูลใหม่
 */
export function useAutosave(saveFn, { delay = POLICY.autosaveDelayMs } = {}) {
  const state = ref('idle')
  const savedAt = ref(null)
  let timer = null
  let pending = null
  let hasPending = false
  let chain = Promise.resolve()
  let busy = 0
  let heldLeaveAfterError = false

  function run() {
    if (!hasPending) return chain
    const payload = pending
    hasPending = false
    pending = null
    busy += 1
    state.value = 'saving'
    chain = chain.then(async () => {
      try {
        await saveFn(payload)
        if (!hasPending) state.value = 'saved'
        savedAt.value = new Date().toISOString()
        heldLeaveAfterError = false
      } catch {
        // เก็บไว้ลองใหม่ ถ้าระหว่างนี้ยังไม่มีข้อมูลใหม่กว่า
        if (!hasPending) { pending = payload; hasPending = true }
        state.value = 'error'
      } finally {
        busy -= 1
      }
    })
    return chain
  }

  function schedule(payload) {
    pending = payload
    hasPending = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => { timer = null; run() }, delay)
  }

  async function flush() {
    if (timer) { clearTimeout(timer); timer = null }
    await run()
    await chain
  }

  const dirty = () => hasPending || busy > 0

  async function guardLeave() {
    await flush()
    if (state.value === 'error' && hasPending && !heldLeaveAfterError) {
      heldLeaveAfterError = true
      return false
    }
    return true
  }

  const onBeforeUnload = (e) => {
    if (!dirty()) return
    flush()
    e.preventDefault()
    e.returnValue = ''
  }
  const onHidden = () => { if (document.visibilityState === 'hidden' && hasPending) flush() }
  const onPageHide = () => { if (hasPending) flush() }

  const instance = getCurrentInstance()
  if (instance) {
    if (instance.appContext.config.globalProperties.$router) {
      onBeforeRouteLeave(guardLeave)
      // หน้าเดิมแต่พารามิเตอร์เปลี่ยน (เช่น ไปอีกเคสหรืออีกปีงบ) ต้องบันทึกของเดิมก่อน ไม่งั้นจะไปบันทึกทับเรคคอร์ดใหม่
      onBeforeRouteUpdate(guardLeave)
    }
    onMounted(() => {
      window.addEventListener('beforeunload', onBeforeUnload)
      window.addEventListener('pagehide', onPageHide)
      document.addEventListener('visibilitychange', onHidden)
    })
    onBeforeUnmount(() => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('visibilitychange', onHidden)
      if (hasPending) flush()
    })
  }

  return { state, savedAt, schedule, flush, dirty }
}
