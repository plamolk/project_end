import { httpClient } from './client'

export const getProfile = () => httpClient.get('/me/profile')
export const updateProfile = (userId, patch) => httpClient.patch('/me/profile', patch)
