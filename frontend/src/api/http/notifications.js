import { httpClient } from './client'

export const list = () => httpClient.get('/notifications')
export const markRead = (id) => httpClient.post(`/notifications/${id}/read`)
export const markAllRead = () => httpClient.post('/notifications/read-all')
