import { test, expect } from 'vitest'
import { memoryStorage, throwingStorage } from '../setup'
import { createMockDb } from '@/api/mock/db'

const seed = () => ({ users: [{ id: 'u1', name: 'ก' }], rounds: [] })

test('persists writes across instances', () => {
  const s = memoryStorage()
  const db = createMockDb({ seed, storage: s })
  db.update('users', 'u1', { name: 'ข' })
  expect(createMockDb({ seed: () => ({ users: [] }), storage: s }).get('users', 'u1').name).toBe('ข')
  expect(db.persistent).toBe(true)
})

test('corrupted JSON falls back to seed', () => {
  const s = memoryStorage({ 'bncc-pa-mock-v2': '{bad' })
  const db = createMockDb({ seed, storage: s })
  expect(db.all('users')).toHaveLength(1)
})

test('throwing storage keeps working in memory', () => {
  const db = createMockDb({ seed, storage: throwingStorage() })
  db.insert('users', { id: 'u2', name: 'ค' })
  expect(db.persistent).toBe(false)
  expect(db.get('users', 'u2').name).toBe('ค')
})

test('null storage works in memory', () => {
  const db = createMockDb({ seed, storage: null })
  expect(db.get('users', 'u1').name).toBe('ก')
  expect(db.persistent).toBe(false)
})

test('reset restores seed and storage', () => {
  const s = memoryStorage()
  const db = createMockDb({ seed, storage: s })
  db.update('users', 'u1', { name: 'ข' })
  db.reset()
  expect(db.get('users', 'u1').name).toBe('ก')
  expect(createMockDb({ seed, storage: s }).get('users', 'u1').name).toBe('ก')
})

test('find, replace, remove, onChange', () => {
  const db = createMockDb({ seed, storage: null })
  let changes = 0
  const off = db.onChange(() => { changes++ })
  db.insert('users', { id: 'u3', name: 'ง' })
  expect(db.find('users', (u) => u.name === 'ง')).toHaveLength(1)
  db.replace('users', 'u3', { id: 'u3', name: 'จ' })
  expect(db.get('users', 'u3').name).toBe('จ')
  db.remove('users', 'u3')
  expect(db.get('users', 'u3')).toBeUndefined()
  off()
  db.insert('users', { id: 'u4' })
  expect(changes).toBe(3)
})

test('returned records are copies (no accidental mutation)', () => {
  const db = createMockDb({ seed, storage: null })
  const u = db.get('users', 'u1')
  u.name = 'แก้นอก'
  expect(db.get('users', 'u1').name).toBe('ก')
})
