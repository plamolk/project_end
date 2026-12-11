import { httpClient } from './client'

export const listDemoAccounts = async () => []
export const loginDemo = () => httpClient.post('/auth/demo')
export const verifyTwoFactor = (code) => httpClient.post('/auth/2fa/verify', { code }).then((r) => r.ok === true)
export const getUser = () => httpClient.get('/auth/me')
export const pendingCounts = (userId) => httpClient.get(`/auth/pending-counts/${userId}`)

// backend จริงเก็บข้อมูลที่เซิร์ฟเวอร์ ไม่ขึ้นกับพื้นที่ของเบราว์เซอร์
export const isStoragePersistent = () => true
export const onDataChange = () => () => {}
