// ตัดสินสิทธิ์การเข้า route (ฝั่งหน้าจอเท่านั้น ฝั่งเซิร์ฟเวอร์ต้องบังคับซ้ำเสมอ)
export function resolveAccess(to, auth) {
  const meta = to.meta || {}
  if (meta.layout === 'public') return { ok: true }
  if (meta.layout === 'auth') {
    if (to.path === '/login/2fa' && !auth.isLoggedIn) return { redirect: '/login' }
    if (to.path === '/choose-role' && !auth.isLoggedIn) return { redirect: '/login' }
    return { ok: true }
  }
  if (!auth.isLoggedIn) return { redirect: `/login?redirect=${to.fullPath}` }
  if (auth.needsTwoFactor) return { redirect: '/login/2fa' }
  if (!auth.currentRole) return { redirect: '/choose-role' }
  if (to.path === '/') return { redirect: auth.homePath }
  if (meta.roles && !meta.roles.includes(auth.currentRole) && !meta.readOnlyFor?.includes(auth.currentRole)) {
    return { redirect: '/403' }
  }
  return { ok: true }
}
