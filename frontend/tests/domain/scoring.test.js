import { test, expect } from 'vitest'
import { round2, scoreByShare, scoreC1, scoreC2, scoreC3, componentScores, averageScores } from '@/domain/scoring'

const max15 = Array(15).fill(4)

test('round2 half-up decimal', () => {
  expect(round2(89.995)).toBe(90)
  expect(round2(1.005)).toBe(1.01)
  expect(round2(86.4)).toBe(86.4)
  expect(round2(79.994)).toBe(79.99)
})

test('part1 15x4 full', () => expect(scoreByShare(Array(15).fill(4), max15, 60)).toBe(60))

test('part1 mixed', () => expect(scoreByShare([3, 3, 4, ...Array(12).fill(2)], max15, 60)).toBe(34))

test('part1 treats null as 0', () => expect(scoreByShare([4, null, ...Array(13).fill(0)], max15, 60)).toBe(4))

test('part1 scales when HR uses 1-5 scale', () => expect(scoreByShare([5, 5], [5, 5], 60)).toBe(60))

test('challenge sum/12*20', () => expect(round2(scoreByShare([3, 3, 4], [4, 4, 4], 20))).toBe(16.67))

test('scoreC1 rounds only the displayed parts and the sum', () => {
  expect(scoreC1(Array(15).fill(3), max15, [3, 3, 4], [4, 4, 4])).toEqual({ c1Part1: 45, c1Part2: 16.67, c1: 61.67 })
})

test('c2 level*2', () => {
  expect(scoreC2(4)).toBe(8)
  expect(scoreC2(null)).toBe(0)
})

test('c3 sum/4', () => expect(scoreC3([4, 4, 4, 4, 4, 3, 3, 3, 3, 3])).toBe(8.75))

test('total adds rounded components', () => {
  const s = componentScores({
    part1Levels: Array(15).fill(3), part1Max: max15,
    challengeLevels: [3, 3, 4], challengeMax: [4, 4, 4],
    c2Level: 4, c3Levels: Array(10).fill(3),
  })
  expect(s).toEqual({ c1Part1: 45, c1Part2: 16.67, c1: 61.67, c2: 8, c3: 7.5, total: 77.17 })
})

test('average of evaluators', () => {
  const a = averageScores([
    { c1Part1: 0, c1Part2: 0, c1: 72, c2: 8, c3: 8, total: 88 },
    { c1Part1: 0, c1Part2: 0, c1: 70.5, c2: 8, c3: 7, total: 85.5 },
  ])
  expect(a.c1).toBe(71.25)
  expect(a.c3).toBe(7.5)
  expect(a.total).toBe(86.75)
})

test('average of empty list is null', () => expect(averageScores([])).toBeNull())
