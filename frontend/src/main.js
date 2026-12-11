import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import '@fontsource/ibm-plex-sans-thai/400.css'
import '@fontsource/ibm-plex-sans-thai/500.css'
import '@fontsource/ibm-plex-sans-thai/600.css'
import './styles/main.css'
import App from './App.vue'
import { brandPreset, primeLocaleTh } from './app/primevue-preset'
import { initAos, refreshAos } from './app/aos'
import { createAppRouter } from './router'

const pinia = createPinia()
const router = createAppRouter()
router.afterEach(() => refreshAos())

createApp(App)
  .use(pinia)
  .use(router)
  .use(PrimeVue, { theme: { preset: brandPreset, options: { darkModeSelector: false, cssLayer: false } }, locale: primeLocaleTh })
  .use(ToastService)
  .use(ConfirmationService)
  .mount('#app')

initAos()
