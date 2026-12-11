import { test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import { validateFiles } from '@/utils/files'
import { POLICY } from '@/config/policy'
import EvidenceUploader from '@/components/EvidenceUploader.vue'

const opts = { types: POLICY.evidenceTypes, maxBytes: POLICY.maxEvidenceBytes, maxCount: POLICY.maxEvidencePerUpload }
const file = (name, type = 'image/jpeg', size = 1000) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}

test('21 files → 20 accepted, 1 rejected for count', () => {
  const r = validateFiles(Array.from({ length: 21 }, (_, i) => file(`p${i}.jpg`)), opts)
  expect(r.accepted).toHaveLength(20)
  expect(r.rejected).toEqual([{ name: 'p20.jpg', reason: 'count' }])
})

test('wrong type and oversized files are rejected', () => {
  const r = validateFiles([file('a.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), file('big.pdf', 'application/pdf', 51 * 1024 * 1024), file('ok.png', 'image/png')], opts)
  expect(r.rejected).toEqual([{ name: 'a.docx', reason: 'type' }, { name: 'big.pdf', reason: 'size' }])
  expect(r.accepted.map((f) => f.name)).toEqual(['ok.png'])
})

test('limitTotal caps the total count', () => {
  const r = validateFiles([file('a.pdf', 'application/pdf'), file('b.pdf', 'application/pdf')], { ...opts, existingCount: 4, limitTotal: 5 })
  expect(r.accepted).toHaveLength(1)
  expect(r.rejected[0].reason).toBe('count')
})

const g = { global: { plugins: [[PrimeVue, { theme: 'none' }], ConfirmationService] } }
const seedList = [
  { id: 'e1', kind: 'file', name: 'รูป 1', url: '', mime: 'image/jpeg', size: 1, caption: '', addedAt: '2026-11-01' },
  { id: 'e2', kind: 'file', name: 'รูป 2', url: '', mime: 'image/jpeg', size: 1, caption: '', addedAt: '2026-11-01' },
]

test('good files are added, bad ones are reported in Thai', async () => {
  const w = mount(EvidenceUploader, { ...g, props: { modelValue: [] } })
  const input = w.find('input[data-test=file-input]')
  Object.defineProperty(input.element, 'files', { value: [file('ok.jpg'), file('bad.docx', 'application/msword')] })
  await input.trigger('change')
  const emitted = w.emitted('update:modelValue')[0][0]
  expect(emitted.map((e) => e.name)).toEqual(['ok.jpg'])
  expect(w.text()).toContain('bad.docx: ชนิดไฟล์ไม่รองรับ (รับ JPG, PNG, WEBP, PDF)')
})

test('move down swaps order', async () => {
  const w = mount(EvidenceUploader, { ...g, props: { modelValue: seedList } })
  await w.findAll('[data-test=move-down]')[0].trigger('click')
  expect(w.emitted('update:modelValue')[0][0].map((e) => e.id)).toEqual(['e2', 'e1'])
})

test('caption edits emit', async () => {
  const w = mount(EvidenceUploader, { ...g, props: { modelValue: seedList } })
  await w.findAll('input[data-test=caption]')[1].setValue('ประชุมแผนก')
  expect(w.emitted('update:modelValue')[0][0][1].caption).toBe('ประชุมแผนก')
})

test('links can be added', async () => {
  const w = mount(EvidenceUploader, { ...g, props: { modelValue: [] } })
  await w.find('[data-test=add-link-toggle]').trigger('click')
  await w.find('input[data-test=link-url]').setValue('https://example.ac.th/lesson')
  await w.find('[data-test=add-link]').trigger('click')
  expect(w.emitted('update:modelValue')[0][0][0]).toMatchObject({ kind: 'link', url: 'https://example.ac.th/lesson' })
})

test('readonly shows files without edit controls', () => {
  const w = mount(EvidenceUploader, { ...g, props: { modelValue: seedList, readonly: true } })
  expect(w.find('input[data-test=file-input]').exists()).toBe(false)
  expect(w.find('[data-test=move-down]').exists()).toBe(false)
  expect(w.text()).toContain('รูป 1')
})
