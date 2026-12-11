import { test, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import VoiceTextarea from '@/components/VoiceTextarea.vue'

class FakeRecognition {
  static last = null
  constructor() { FakeRecognition.last = this; this.started = false }
  start() { this.started = true }
  stop() { this.started = false; this.onend?.() }
  say(text, isFinal = true) {
    this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal })] })
  }
  fail(error) { this.onerror?.({ error }); this.onend?.() }
}

afterEach(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition })

const props = { modelValue: 'ก', label: 'ผลลัพธ์ (Outcomes)', id: 'outcomes' }

test('no speech API → no mic button, textarea still works', async () => {
  const w = mount(VoiceTextarea, { props })
  expect(w.text()).not.toContain('กดพูด')
  await w.find('textarea').setValue('พิมพ์เอง')
  expect(w.emitted('update:modelValue')[0]).toEqual(['พิมพ์เอง'])
  expect(w.find('label').attributes('for')).toBe('outcomes')
})

test('final speech is appended after existing text', async () => {
  window.webkitSpeechRecognition = FakeRecognition
  const w = mount(VoiceTextarea, { props })
  await w.find('[data-test=mic]').trigger('click')
  expect(FakeRecognition.last.lang).toBe('th-TH')
  expect(w.text()).toContain('หยุดฟัง')
  FakeRecognition.last.say('ข', false)
  await w.vm.$nextTick()
  expect(w.text()).toContain('กำลังฟัง…')
  FakeRecognition.last.say('ข')
  expect(w.emitted('update:modelValue')[0]).toEqual(['ก ข'])
})

test('not-allowed error: button resets, text kept, message shown', async () => {
  window.webkitSpeechRecognition = FakeRecognition
  const w = mount(VoiceTextarea, { props })
  await w.find('[data-test=mic]').trigger('click')
  FakeRecognition.last.fail('not-allowed')
  await w.vm.$nextTick()
  expect(w.find('[data-test=mic]').text()).toContain('กดพูด')
  expect(w.emitted('update:modelValue')).toBeUndefined()
  expect(w.text()).toContain('ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน')
})

test('no-speech and network errors have Thai messages', async () => {
  window.webkitSpeechRecognition = FakeRecognition
  const w = mount(VoiceTextarea, { props })
  await w.find('[data-test=mic]').trigger('click')
  FakeRecognition.last.fail('no-speech')
  await w.vm.$nextTick()
  expect(w.text()).toContain('ไม่ได้ยินเสียง ลองพูดใหม่อีกครั้ง')
  await w.find('[data-test=mic]').trigger('click')
  FakeRecognition.last.fail('network')
  await w.vm.$nextTick()
  expect(w.text()).toContain('แปลงเสียงไม่ได้ ตรวจสอบอินเทอร์เน็ต')
})

test('readonly hides the mic and disables editing', () => {
  window.webkitSpeechRecognition = FakeRecognition
  const w = mount(VoiceTextarea, { props: { ...props, readonly: true } })
  expect(w.find('[data-test=mic]').exists()).toBe(false)
  expect(w.find('textarea').attributes('readonly')).toBeDefined()
})
