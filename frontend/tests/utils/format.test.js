import { test, expect } from 'vitest'
import { formatThaiDate, formatThaiTime, formatScore } from '@/utils/format'
import { STANDING_LABELS, ROLE_LABELS, STATUS_LABELS } from '@/constants/labels'

test('Thai Buddhist-era dates', () => {
  expect(formatThaiDate('2027-03-31', 'short')).toBe('31 มี.ค. 2570')
  expect(formatThaiDate('2027-03-31', 'long')).toBe('31 มีนาคม 2570')
  expect(formatThaiDate(null)).toBe('—')
})

test('Thai time with น.', () => expect(formatThaiTime('2026-12-10T03:42:00Z')).toBe('10:42 น.'))

test('scores always show 2 decimals', () => {
  expect(formatScore(86.4)).toBe('86.40')
  expect(formatScore(8)).toBe('8.00')
  expect(formatScore(null)).toBe('—')
})

test('labels', () => {
  expect(STANDING_LABELS.professional).toBe('ครูชำนาญการ')
  expect(STANDING_LABELS.none).toBe('ครู (ยังไม่มีวิทยฐานะ)')
  expect(ROLE_LABELS.evaluator).toBe('ผู้ประเมิน')
  expect(STATUS_LABELS.salary.locked).toBe('ล็อกแล้ว')
})

import { daysLeft } from '@/utils/format'
test('daysLeft counts Bangkok calendar days to a deadline', () => {
  expect(daysLeft('2027-03-31', new Date('2026-12-11T03:00:00Z'))).toBe(110)
  expect(daysLeft('2026-12-11', new Date('2026-12-11T17:30:00Z'))).toBe(-1)
  expect(daysLeft('2026-12-11', new Date('2026-12-11T16:00:00Z'))).toBe(0)
})
