import { test, expect } from 'vitest'
import { sha256 } from '@/utils/sha256'

test('sha256 known vectors', () => {
  expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  expect(sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
})

test('sha256 hashes UTF-8 (Thai text)', () => {
  expect(sha256('ก')).toBe(sha256('\u0e01'))
  expect(sha256('ก')).not.toBe(sha256('ข'))
  expect(sha256('ก')).toMatch(/^[0-9a-f]{64}$/)
})
