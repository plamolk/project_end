import { httpClient } from './client'

export const getShare = (token) => httpClient.get(`/share/${token}`)
