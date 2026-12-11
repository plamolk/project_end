import { test, expect } from 'vitest'
import { mockMatchMedia } from '../setup'
import { shouldReduceMotion, AOS_OPTIONS } from '@/app/aos'

test('reduced motion disables AOS', () => {
  mockMatchMedia({ '(prefers-reduced-motion: reduce)': true })
  expect(shouldReduceMotion()).toBe(true)
})

test('normal motion keeps AOS on', () => {
  mockMatchMedia({})
  expect(shouldReduceMotion()).toBe(false)
})

test('AOS options are restrained', () => {
  expect(AOS_OPTIONS).toMatchObject({ once: true, duration: 300, offset: 24, easing: 'ease-out' })
})
