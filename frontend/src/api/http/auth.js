import { httpClient } from './client'

export const listDemoAccounts = async () => []
export const login = (username, password) => httpClient.post('/auth/login', { username, password })
export const changePassword = (_userId, newPassword) => httpClient.post('/auth/password', { newPassword })
export const startTwoFactorSetup = () => httpClient.post('/auth/2fa/setup')
export const confirmTwoFactorSetup = (_userId, code) => httpClient.post('/auth/2fa/setup/confirm', { code })
export const verifyTwoFactor = (_userId, code) => httpClient.post('/auth/2fa/verify', { code }).then((r) => r.ok === true)
export const listAccounts = ({ q = '' } = {}) => httpClient.get(`/accounts?q=${encodeURIComponent(q)}`)
export const getAccount = (userId) => httpClient.get(`/accounts/${userId}`)
export const resetPassword = (_actorId, userId) => httpClient.post(`/accounts/${userId}/reset-password`)
export const resetTwoFactor = (_actorId, userId) => httpClient.post(`/accounts/${userId}/reset-2fa`).then(() => true)
export const getUser = () => httpClient.get('/auth/me')
export const pendingCounts = (userId) => httpClient.get(`/auth/pending-counts/${userId}`)

// backend จริงเก็บข้อมูลที่เซิร์ฟเวอร์ ไม่ขึ้นกับพื้นที่ของเบราว์เซอร์
export const isStoragePersistent = () => true
export const onDataChange = () => () => {}
