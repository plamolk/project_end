import { test, expect } from 'vitest'
import { paProgress, isPaComplete, STANDARD_CODES } from '@/domain/pa-progress'

function makePa(overrides = {}) {
  const ind = (part, code, area = null, extra = {}) => ({ id: `professional:${part}:${code}`, standing: 'professional', part, area, code, title: code, scale: 4, evidenceRequired: false, ...extra })
  const indicators = [
    ...['1.1', '1.2', '1.3', '1.4'].map((c) => ind('workload', c)),
    ...STANDARD_CODES.map((c) => ind('standard', c, Number(c[0]))),
    ...['method', 'quantitative', 'qualitative'].map((c) => ind('challenge', c)),
  ]
  return {
    indicators,
    workload: [],
    entries: [],
    challenge: { title: '', problem: '', method: '', expectedQuantitative: '', expectedQualitative: '', actualResult: '', evidence: [] },
    ...overrides,
  }
}

const entry = (code, fields = {}) => ({ id: `e-${code}`, indicatorId: `professional:standard:${code}`, tasks: 'ทำ', outcomes: 'ผล', indicatorText: 'ตัวชี้วัด', evidence: [], ...fields })

test('15 standard codes', () => expect(STANDARD_CODES).toEqual(['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3']))

test('empty PA is 0 of 22', () => {
  const p = paProgress(makePa())
  expect(p).toMatchObject({ done: 0, total: 22 })
  expect(p.items).toHaveLength(22)
  expect(p.items[0]).toEqual({ key: 'workload-1.1', group: 'workload', status: 'empty' })
})

test('workload, indicator and challenge-method count as done', () => {
  const pa = makePa({
    workload: [{ id: 'w1', semester: '2/2569', categoryCode: '1.1', title: 'วิชา', detail: '', hours: 8 }],
    entries: [entry('1.1')],
    challenge: { title: 'เรื่อง', problem: 'ปัญหา', method: 'วิธี', expectedQuantitative: '', expectedQualitative: '', actualResult: '', evidence: [] },
  })
  expect(paProgress(pa).done).toBe(3)
})

test('workload row with 0 hours does not count', () => {
  const pa = makePa({ workload: [{ id: 'w1', semester: '2/2569', categoryCode: '1.2', title: 'งาน', detail: '', hours: 0 }] })
  expect(paProgress(pa).done).toBe(0)
})

test('whitespace-only field keeps the indicator empty', () => {
  const p = paProgress(makePa({ entries: [entry('1.1', { outcomes: '  ' })] }))
  expect(p.items.find((i) => i.key === 'ind-1.1').status).toBe('empty')
})

test('required evidence missing → missing_evidence and not done', () => {
  const pa = makePa({ entries: [entry('1.2')] })
  pa.indicators.find((i) => i.code === '1.2' && i.part === 'standard').evidenceRequired = true
  const p = paProgress(pa)
  expect(p.items.find((i) => i.key === 'ind-1.2').status).toBe('missing_evidence')
  expect(p.done).toBe(0)
})

test('one complete entry among several is enough; actual result not required', () => {
  const pa = makePa({
    entries: [entry('2.1', { tasks: '' }), entry('2.1')],
    challenge: { title: '', problem: '', method: '', expectedQuantitative: 'ร้อยละ 70', expectedQualitative: 'ดีขึ้น', actualResult: '', evidence: [] },
  })
  const p = paProgress(pa)
  expect(p.items.find((i) => i.key === 'ind-2.1').status).toBe('done')
  expect(p.items.find((i) => i.key === 'challenge-quantitative').status).toBe('done')
  expect(p.items.find((i) => i.key === 'challenge-qualitative').status).toBe('done')
  expect(p.done).toBe(3)
})

test('isPaComplete only when all 22 done', () => {
  const pa = makePa({
    workload: ['1.1', '1.2', '1.3', '1.4'].map((c, i) => ({ id: `w${i}`, semester: '2/2569', categoryCode: c, title: 'x', detail: '', hours: 1 })),
    entries: STANDARD_CODES.map((c) => entry(c)),
    challenge: { title: 'ก', problem: 'ข', method: 'ค', expectedQuantitative: 'ง', expectedQualitative: 'จ', actualResult: '', evidence: [] },
  })
  expect(isPaComplete(pa)).toBe(true)
  pa.entries.pop()
  expect(isPaComplete(pa)).toBe(false)
})
