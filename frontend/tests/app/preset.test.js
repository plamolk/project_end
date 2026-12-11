import { test, expect } from 'vitest'
import { brandPreset, primeLocaleTh } from '@/app/primevue-preset'

test('brand preset maps primary to college red', () => {
  expect(brandPreset.semantic.primary[600]).toBe('#A50E1B')
  expect(brandPreset.semantic.primary[700]).toBe('#7F131B')
  expect(brandPreset.semantic.primary[50]).toBe('#FBECEC')
})

test('Thai locale', () => {
  expect(primeLocaleTh.accept).toBe('ตกลง')
  expect(primeLocaleTh.reject).toBe('ยกเลิก')
  expect(primeLocaleTh.dayNamesMin[0]).toBe('อา')
  expect(primeLocaleTh.monthNamesShort[2]).toBe('มี.ค.')
  expect(primeLocaleTh.emptyMessage).toBe('ไม่มีข้อมูล')
})
