/** รับเฉพาะ path ภายในแอป (กัน open redirect เช่น //evil.example) */
export function safeRedirect(value) {
  const v = Array.isArray(value) ? value[0] : value
  if (typeof v !== 'string' || !v.startsWith('/') || v.startsWith('//') || v.startsWith('/\\')) return null
  if (v.startsWith('/login') || v.startsWith('/choose-role')) return null
  return v
}
