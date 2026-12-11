// ย่อรูปก่อนเก็บ (รูปโปรไฟล์ ลายเซ็น) เพื่อไม่ให้เต็มพื้นที่เก็บของเบราว์เซอร์และส่งขึ้นเซิร์ฟเวอร์เร็วขึ้น

/** ขนาดใหม่ที่พอดีกรอบ โดยคงสัดส่วนและไม่ขยายรูปเล็ก */
export function fitWithin(width, height, maxWidth, maxHeight) {
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/**
 * ย่อรูปให้อยู่ในกรอบแล้วคืนเป็น data URL · เบราว์เซอร์วาดรูปไม่ได้ คืนรูปเดิม
 * @param {File} file
 * @param {{ maxWidth: number, maxHeight: number, type?: string, quality?: number }} options
 */
export async function shrinkImage(file, { maxWidth, maxHeight, type = file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality = 0.85 }) {
  try {
    if (typeof createImageBitmap !== 'function') throw new Error('no bitmap')
    const bitmap = await createImageBitmap(file)
    const size = fitWithin(bitmap.width, bitmap.height, maxWidth, maxHeight)
    const canvas = document.createElement('canvas')
    canvas.width = size.width
    canvas.height = size.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no canvas')
    ctx.drawImage(bitmap, 0, 0, size.width, size.height)
    bitmap.close?.()
    return canvas.toDataURL(type, quality)
  } catch {
    return readAsDataUrl(file)
  }
}
