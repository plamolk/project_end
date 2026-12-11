import { onBeforeUnmount, ref } from 'vue'

const ERRORS = { 'not-allowed': 'not_allowed', 'service-not-allowed': 'not_allowed', 'no-speech': 'no_speech', network: 'network' }

/** พิมพ์ด้วยเสียงผ่านตัวแปลงของเบราว์เซอร์ (Web Speech API) README 6.4 */
export function useSpeech({ lang = 'th-TH' } = {}) {
  const Ctor = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
  const supported = Boolean(Ctor)
  const listening = ref(false)
  const interim = ref('')
  const error = ref(null)
  let rec = null

  function start(onFinalText) {
    if (!supported || listening.value) return
    error.value = null
    interim.value = ''
    rec = new Ctor()
    rec.lang = lang
    rec.continuous = true
    rec.interimResults = true
    rec.onresult = (event) => {
      let temp = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = result[0]?.transcript || ''
        if (result.isFinal) onFinalText(text.trim())
        else temp += text
      }
      interim.value = temp
    }
    rec.onerror = (event) => {
      error.value = ERRORS[event.error] || 'other'
      listening.value = false
    }
    rec.onend = () => {
      listening.value = false
      interim.value = ''
    }
    try {
      rec.start()
      listening.value = true
    } catch {
      error.value = 'other'
      listening.value = false
    }
  }

  function stop() {
    if (rec && listening.value) rec.stop()
    listening.value = false
  }

  onBeforeUnmount(stop)

  return { supported, listening, interim, error, start, stop }
}
