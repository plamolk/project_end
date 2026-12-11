import { test, expect } from 'vitest'
import { GRADES, gradeOf } from '@/domain/grade'
import { round2 } from '@/domain/scoring'

test('grade boundaries', () => {
  expect(gradeOf(90).key).toBe('excellent')
  expect(gradeOf(89.99).key).toBe('very_good')
  expect(gradeOf(round2(89.995)).key).toBe('excellent')
  expect(gradeOf(80).key).toBe('very_good')
  expect(gradeOf(79.99).key).toBe('good')
  expect(gradeOf(60).key).toBe('fair')
  expect(gradeOf(59.99).key).toBe('improve')
})

test('grade labels in Thai', () => {
  expect(GRADES.map((g) => g.label)).toEqual(['ดีเด่น', 'ดีมาก', 'ดี', 'พอใช้', 'ต้องปรับปรุง'])
  expect(gradeOf(86.4).label).toBe('ดีมาก')
})
