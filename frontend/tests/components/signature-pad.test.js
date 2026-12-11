import { test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SignaturePad from '@/components/SignaturePad.vue'

test('clearing emits null', async () => {
  const w = mount(SignaturePad, { props: { modelValue: 'data:image/png;base64,AAAA' } })
  expect(w.find('img').attributes('src')).toBe('data:image/png;base64,AAAA')
  await w.find('[data-test=signature-clear]').trigger('click')
  expect(w.emitted('update:modelValue')[0]).toEqual([null])
})

test('readonly shows the image without controls', () => {
  const w = mount(SignaturePad, { props: { modelValue: 'data:image/png;base64,AAAA', readonly: true } })
  expect(w.find('[data-test=signature-clear]').exists()).toBe(false)
  expect(w.find('canvas').exists()).toBe(false)
})

test('empty pad shows a canvas with a Thai label', () => {
  const w = mount(SignaturePad, { props: { modelValue: null } })
  expect(w.find('canvas').attributes('aria-label')).toBe('พื้นที่เซ็นชื่อ')
})
