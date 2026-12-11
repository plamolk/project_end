import { onBeforeUnmount, onMounted } from 'vue'

/** เรียก handler เมื่อคลิกหรือกด Escape นอกองค์ประกอบ */
export function useClickOutside(elRef, handler) {
  const onClick = (e) => { if (elRef.value && !elRef.value.contains(e.target)) handler() }
  const onKey = (e) => { if (e.key === 'Escape') handler() }
  onMounted(() => { document.addEventListener('mousedown', onClick); document.addEventListener('keydown', onKey) })
  onBeforeUnmount(() => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey) })
}
