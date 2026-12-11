import { test, expect } from 'vitest'
import api from '@/api'
import { ApiError } from '@/api/errors'
import { withLatency, setMockLatency, setMockFailureRate } from '@/api/mock/latency'

test('api facade picks mock by default', () => {
  expect(typeof api.teacher.getPa).toBe('function')
  expect(typeof api.auth.loginDemo).toBe('function')
})

test('withLatency resolves the value', async () => {
  setMockLatency(0)
  await expect(withLatency(() => 5)()).resolves.toBe(5)
})

test('failure switch rejects with ApiError', async () => {
  setMockLatency(0)
  setMockFailureRate(1)
  await expect(withLatency(() => 5)()).rejects.toBeInstanceOf(ApiError)
  setMockFailureRate(0)
})

test('ApiError carries code and details', () => {
  const e = new ApiError('VALIDATION', 'ข้อมูลไม่ครบ', { missing: ['a'] })
  expect(e.code).toBe('VALIDATION')
  expect(e.message).toBe('ข้อมูลไม่ครบ')
  expect(e.details.missing).toEqual(['a'])
})
