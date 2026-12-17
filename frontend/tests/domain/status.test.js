import { test, expect } from 'vitest'
import { canTransition, hasEvaluationStarted, isPaTextLocked, isPastDeadline, isSalaryEditable, evidenceForRound } from '@/domain/status'
import { POLICY } from '@/config/policy'

test('allowed transitions', () => {
  expect(canTransition('salary', 'submitted', 'draft')).toBe(true)
  expect(canTransition('salary', 'locked', 'completed')).toBe(true)
  expect(canTransition('pa', 'submitted', 'draft')).toBe(false)
  expect(canTransition('assignment', 'confirmed', 'draft')).toBe(false)
  expect(canTransition('round', 'draft', 'open')).toBe(true)
})

test('deadline counts until 23:59:59 Bangkok time', () => {
  expect(isPastDeadline('2027-03-31', new Date('2027-03-31T16:59:00Z'))).toBe(false)
  expect(isPastDeadline('2027-03-31', new Date('2027-03-31T17:00:01Z'))).toBe(true)
})

test('evaluation started when any assignment left pending', () => {
  expect(hasEvaluationStarted([{ status: 'pending' }])).toBe(false)
  expect(hasEvaluationStarted([{ status: 'pending' }, { status: 'draft' }])).toBe(true)
})

test('PA text locks once round-1 evaluation starts', () => {
  expect(isPaTextLocked({ status: 'submitted' }, [{ status: 'pending' }, { status: 'draft' }])).toBe(true)
  expect(isPaTextLocked({ status: 'submitted' }, [{ status: 'pending' }])).toBe(false)
  expect(isPaTextLocked({ status: 'draft' }, [{ status: 'draft' }])).toBe(false)
})

test('salary editable rules', () => {
  const round = { teacherDeadline: '2027-03-31' }
  const now = new Date('2027-01-10T03:00:00Z')
  expect(isSalaryEditable({ status: 'submitted' }, [{ status: 'pending' }], round, now)).toBe(true)
  expect(isSalaryEditable({ status: 'submitted' }, [{ status: 'draft' }], round, now)).toBe(false)
  expect(isSalaryEditable({ status: 'draft' }, [], round, new Date('2027-04-02T00:00:00Z'))).toBe(false)
  expect(isSalaryEditable({ status: 'completed' }, [], round, now)).toBe(false)
})

test('evidence visible to a round is what was attached before submission', () => {
  const ev = [{ addedAt: '2027-01-01' }, { addedAt: '2027-05-01' }]
  expect(evidenceForRound(ev, '2027-03-01')).toHaveLength(1)
  expect(evidenceForRound(ev, null)).toHaveLength(2)
})

test('policy is frozen with spec defaults', () => {
  expect(Object.isFrozen(POLICY)).toBe(true)
  expect(POLICY.passwordLogin).toBe(true)
  expect(POLICY.loginMaxAttempts).toBe(5)
  expect(POLICY.loginLockMinutes).toBe(15)
  expect(POLICY.passwordMinLength).toBe(8)
  expect(POLICY.backupCodeCount).toBe(10)
  expect(POLICY.mockTwoFactorCode).toBe('123456')
  expect(POLICY.maxEvidenceBytes).toBe(52428800)
  expect(POLICY.maxEvidencePerUpload).toBe(20)
  expect(POLICY.maxSignedFiles).toBe(5)
})
