import { ref } from 'vue'

/** กันกดส่งซ้ำ: ระหว่างกำลังส่ง การเรียกซ้ำจะได้ promise เดิม */
export function useSubmitOnce(fn) {
  const pending = ref(false)
  let current = null
  function run(...args) {
    if (current) return current
    pending.value = true
    let started
    try { started = Promise.resolve(fn(...args)) } catch (e) { started = Promise.reject(e) }
    current = started.finally(() => { pending.value = false; current = null })
    return current
  }
  return { run, pending }
}
