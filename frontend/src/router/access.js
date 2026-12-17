// ขั้นเข้าระบบที่ต้องผ่านตามลำดับ (รหัสผ่านใหม่ → ตั้งค่า 2FA → รหัส 6 หลัก)
const STEP_PAGES = ['/login/change-password', '/login/2fa-setup', '/login/2fa']

// ตัดสินสิทธิ์การเข้า route (ฝั่งหน้าจอเท่านั้น ฝั่งเซิร์ฟเวอร์ต้องบังคับซ้ำเสมอ)
export function resolveAccess(to, auth) {
  const meta = to.meta || {}
  if (meta.layout === 'public') return { ok: true }
  if (meta.layout === 'auth') {
    if (STEP_PAGES.includes(to.path)) {
      if (!auth.isLoggedIn) return { redirect: '/login' }
      if (auth.pendingPath !== to.path) return { redirect: auth.pendingPath || auth.homePath }
      return { ok: true }
    }
    if (to.path === '/choose-role') {
      if (!auth.isLoggedIn) return { redirect: '/login' }
      if (auth.pendingPath) return { redirect: auth.pendingPath }
    }
    return { ok: true }
  }
  if (!auth.isLoggedIn) return { redirect: `/login?redirect=${to.fullPath}` }
  if (auth.pendingPath) return { redirect: auth.pendingPath }
  if (auth.needsTwoFactor) return { redirect: '/login/2fa' }
  if (!auth.currentRole) return { redirect: '/choose-role' }
  if (to.path === '/') return { redirect: auth.homePath }
  if (meta.roles && !meta.roles.includes(auth.currentRole) && !meta.readOnlyFor?.includes(auth.currentRole)) {
    return { redirect: '/403' }
  }
  return { ok: true }
}
