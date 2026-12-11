<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import { IconUserCircle, IconUpload } from '@tabler/icons-vue'
import api from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useSubmitOnce } from '@/composables/useSubmitOnce'
import { STANDING_LABELS, ROLE_LABELS, USER_TYPE_LABELS } from '@/constants/labels'
import PageHeader from '@/components/PageHeader.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ErrorState from '@/components/ErrorState.vue'
import SignaturePad from '@/components/SignaturePad.vue'
import { shrinkImage } from '@/utils/images'

const auth = useAuthStore()
const toast = useToast()
const state = ref('loading')
const form = ref(null)
const original = ref(null)
const avatarError = ref('')

async function load() {
  state.value = 'loading'
  try {
    const p = await api.account.getProfile(auth.user.id)
    original.value = p
    form.value = { name: p.name, phone: p.phone || '', avatarUrl: p.avatarUrl || '', signatureUrl: p.signatureUrl || null }
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}
onMounted(load)

const isEvaluator = computed(() => original.value?.roles.includes('evaluator'))
const changed = computed(() => form.value && original.value && ['name', 'phone', 'avatarUrl', 'signatureUrl'].some((k) => (form.value[k] || '') !== (original.value[k] || '')))

async function pickAvatar(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { avatarError.value = 'รับเฉพาะรูป PNG, JPG, WEBP'; return }
  if (file.size > 2 * 1024 * 1024) { avatarError.value = 'รูปโปรไฟล์ต้องไม่เกิน 2 MB'; return }
  avatarError.value = ''
  form.value.avatarUrl = await shrinkImage(file, { maxWidth: 256, maxHeight: 256, type: 'image/jpeg' })
}

const { run: save, pending } = useSubmitOnce(async () => {
  try {
    const saved = await api.account.updateProfile(auth.user.id, { ...form.value, signatureUrl: form.value.signatureUrl || '' })
    original.value = { ...original.value, ...saved }
    auth.setUser({ ...auth.user, name: saved.name, avatarUrl: saved.avatarUrl })
    toast.add({ severity: 'success', summary: 'บันทึกโปรไฟล์แล้ว', life: 2500 })
  } catch (e) {
    toast.add({ severity: 'error', summary: 'บันทึกไม่สำเร็จ', detail: e.message, life: 5000 })
  }
})
</script>

<template>
  <div class="max-w-3xl">
    <PageHeader title="โปรไฟล์ของฉัน" />
    <SkeletonBlock v-if="state === 'loading'" :lines="6" />
    <ErrorState v-else-if="state === 'error'" @retry="load" />
    <form v-else class="flex flex-col gap-5" @submit.prevent="save">
      <section class="card p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
        <div class="flex flex-col items-center gap-2 shrink-0">
          <img v-if="form.avatarUrl" :src="form.avatarUrl" alt="รูปโปรไฟล์" class="avatar object-cover" />
          <IconUserCircle v-else :size="96" class="text-3" aria-hidden="true" />
          <label class="btn" for="avatar-input"><IconUpload :size="16" aria-hidden="true" />เปลี่ยนรูป</label>
          <input id="avatar-input" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="pickAvatar" />
          <p v-if="avatarError" class="text-xs" style="color: var(--brand-700)" role="alert">{{ avatarError }}</p>
        </div>
        <div class="flex-1 grid gap-4 sm:grid-cols-2">
          <label class="field sm:col-span-2"><span>ชื่อ-สกุล</span><input v-model="form.name" data-test="profile-name" type="text" class="text-input" required /></label>
          <label class="field"><span>อีเมลที่ใช้เข้าสู่ระบบ</span><input data-test="profile-email" type="email" class="text-input" :value="original.email" readonly /></label>
          <label class="field"><span>เบอร์โทร</span><input v-model="form.phone" data-test="profile-phone" type="tel" inputmode="tel" class="text-input" placeholder="0xx-xxx-xxxx" /></label>
          <label v-if="original.departmentName" class="field"><span>แผนก</span><input type="text" class="text-input" :value="original.departmentName" readonly /></label>
          <label v-if="original.standing" class="field"><span>วิทยฐานะ</span><input type="text" class="text-input" :value="STANDING_LABELS[original.standing]" readonly /></label>
          <label v-if="original.type === 'external'" class="field sm:col-span-2"><span>ประเภทบัญชี</span><input type="text" class="text-input" :value="`${USER_TYPE_LABELS.external} · ${original.org || ''}`" readonly /></label>
          <p class="text-xs text-2 sm:col-span-2">บทบาท: {{ original.roles.map((r) => ROLE_LABELS[r]).join(' · ') }} · แผนก วิทยฐานะ และบทบาท แก้ได้โดยแอดมินเท่านั้น</p>
        </div>
      </section>

      <section v-if="isEvaluator" class="card p-5 sm:p-6">
        <SignaturePad v-model="form.signatureUrl" label="ลายเซ็นสำหรับการยืนยันผลประเมิน" />
      </section>

      <div class="flex gap-2">
        <Button type="submit" data-test="profile-save" label="บันทึก" :loading="pending" :disabled="!changed || pending" />
      </div>
    </form>
  </div>
</template>

<style scoped>
.avatar { width: 96px; height: 96px; border-radius: 999px; border: 1px solid var(--line); }
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; width: 100%; }
.text-input[readonly] { background: var(--surface-2); border-color: var(--line); color: var(--text-2); }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; cursor: pointer; font-size: var(--fs-14); }
</style>
