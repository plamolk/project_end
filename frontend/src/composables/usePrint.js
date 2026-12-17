import { nextTick, onBeforeUnmount, ref } from 'vue'

/**
 * พิมพ์เอกสาร: เปิด print root (Teleport ไป body) → รอวาดและฟอนต์ → window.print()
 * ล้างสถานะเมื่อ afterprint · ถ้าเบราว์เซอร์ไม่ส่ง afterprint ก็ไม่เสียหาย เพราะ print root ซ่อนอยู่บนจอ
 * ถ้าไม่มี beforeprint ภายใน blockedAfterMs (เช่น กรอบ iframe ที่ห้ามพิมพ์) → blocked = true และปิด print root
 */
export function usePrint({ blockedAfterMs = 1000 } = {}) {
  const printing = ref(false)
  const blocked = ref(false)
  let started = false
  let timer = null

  const onBefore = () => { started = true }

  function finish() {
    printing.value = false
    document.body.classList.remove('is-printing')
    window.removeEventListener('afterprint', finish)
  }

  async function print() {
    if (printing.value) finish()
    clearTimeout(timer)
    blocked.value = false
    started = false
    printing.value = true
    document.body.classList.add('is-printing')
    window.addEventListener('afterprint', finish)
    window.addEventListener('beforeprint', onBefore, { once: true })
    await nextTick()
    try { await document.fonts?.ready } catch { /* ไม่มี Font Loading API */ }
    window.print()
    timer = setTimeout(() => {
      window.removeEventListener('beforeprint', onBefore)
      if (!started && printing.value) {
        blocked.value = true
        finish()
      }
    }, blockedAfterMs)
  }

  onBeforeUnmount(() => {
    clearTimeout(timer)
    window.removeEventListener('beforeprint', onBefore)
    finish()
  })
  return { printing, blocked, print }
}
