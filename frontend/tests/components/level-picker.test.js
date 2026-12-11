import { test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LevelPicker from '@/components/LevelPicker.vue'

const base = { label: 'ระดับที่ประเมินตนเอง', name: 'lv' }

test('renders one option per level', () => {
  const w = mount(LevelPicker, { props: { ...base, modelValue: null, max: 5 } })
  expect(w.findAll('input[type=radio]')).toHaveLength(5)
  expect(w.find('legend').text()).toBe('ระดับที่ประเมินตนเอง')
})

test('choosing a level emits it', async () => {
  const w = mount(LevelPicker, { props: { ...base, modelValue: null, max: 4 } })
  await w.findAll('input[type=radio]')[2].setValue(true)
  expect(w.emitted('update:modelValue')[0]).toEqual([3])
})

test('arrow keys move the level', async () => {
  const w = mount(LevelPicker, { props: { ...base, modelValue: 3, max: 4 } })
  await w.find('fieldset').trigger('keydown', { key: 'ArrowRight' })
  expect(w.emitted('update:modelValue')[0]).toEqual([4])
  await w.setProps({ modelValue: 1 })
  await w.find('fieldset').trigger('keydown', { key: 'ArrowLeft' })
  expect(w.emitted('update:modelValue')).toHaveLength(1)
})

test('readonly never emits', async () => {
  const w = mount(LevelPicker, { props: { ...base, modelValue: 2, max: 4, readonly: true } })
  await w.findAll('input[type=radio]')[3].setValue(true)
  await w.find('fieldset').trigger('keydown', { key: 'ArrowRight' })
  expect(w.emitted('update:modelValue')).toBeUndefined()
})

test('shows description of the chosen level and difference from teacher', () => {
  const w = mount(LevelPicker, { props: { ...base, modelValue: 3, max: 4, descriptions: ['ต่ำมาก', 'ต่ำ', 'ตามระดับ', 'สูงกว่า'], compareLevel: 4 } })
  expect(w.text()).toContain('ตามระดับ')
  expect(w.text()).toContain('ต่างจากที่ครูให้ตนเอง 1 ระดับ')
  expect(w.text()).toContain('ครูให้ตนเอง')
})
