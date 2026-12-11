import axios from 'axios'
import { env } from '@/config/env'
import { ApiError } from '../errors'

export const httpClient = axios.create({ baseURL: env.apiBaseUrl, withCredentials: true })

const CODE_BY_STATUS = { 400: 'VALIDATION', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT', 422: 'VALIDATION' }

httpClient.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status
    const code = CODE_BY_STATUS[status] || 'NETWORK'
    throw new ApiError(code, err.response?.data?.message || 'เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง', err.response?.data?.details)
  },
)
