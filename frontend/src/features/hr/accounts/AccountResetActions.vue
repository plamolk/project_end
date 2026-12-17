<script setup>
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { IconCopy } from '@tabler/icons-vue'
import api from '@/api'
import { canResetAccount } from '@/domain/password'
import { useAuthStore } from '@/stores/auth'

// ปุ่มรีเซ็ตรหัสผ่าน / 2FA (ใช้ทั้งหน้างานบุคลากรและลิ้นชักผู้ใช้ของแอดมิน)
const props = defineProps({ account: { type: Object, required: true } })
const emit = defineEmits(['changed'])
const auth = useAuthStore()
const confirm = useConfirm()
const toast = useToast()
const temp = ref('')
const copied = ref(false)
const busy = ref(false)

const allowed = computed(() => canResetAccount(auth.user, props.account))
const reason = computed(() => {
  if (props.account.id === auth.user?.id) return 'บัญชีของคุณเอง ให้ผู้ดูแลคนอื่นรีเซ็ต'
  if (props.account.roles?.includes('admin')) return 'แอดมินเท่านั้นที่รีเซ็ตได้'
  return 'ไม่มีสิทธิ์รีเซ็ตบัญชีนี้'
})

function fail(e) {
  toast.add({ severity: 'error', summary: e?.message || 'รีเซ็ตไม่สำเร็จ ลองใหม่', life: 5000 })
}

function askPassword() {
  const first = !props.account.hasPassword
  confirm.require({
    header: first ? 'ออกรหัสผ่านชั่วคราว' : 'รีเซ็ตรหัสผ่าน',
    message: first
      ? `ออกรหัสผ่านชั่วคราวให้ ${props.account.name} เจ้าของบัญชีต้องตั้งรหัสใหม่เมื่อเข้าครั้งแรก`
      : `ออกรหัสผ่านชั่วคราวให้ ${props.account.name} รหัสเดิมจะใช้ไม่ได้ทันที และต้องตั้งรหัสใหม่เมื่อเข้าครั้งถัดไป`,
    acceptLabel: 'ออกรหัสชั่วคราว',
    rejectLabel: 'ยกเลิก',
    accept: async () => {
      busy.value = true
      try {
        temp.value = (await api.auth.resetPassword(auth.user.id, props.account.id)).tempPassword
        copied.value = false
        emit('changed')
      } catch (e) { fail(e) } finally { busy.value = false }
    },
  })
}

function askTwoFactor() {
  confirm.require({
    header: 'รีเซ็ตการยืนยันตัวตนสองชั้น',
    message: `ล้าง Google Authenticator ของ ${props.account.name} (เช่น ทำโทรศัพท์หาย) เข้าครั้งถัดไปต้องสแกน QR ใหม่`,
    acceptLabel: 'รีเซ็ต 2FA',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: async () => {
      busy.value = true
      try {
        await api.auth.resetTwoFactor(auth.user.id, props.account.id)
        toast.add({ severity: 'success', summary: `รีเซ็ต 2FA ของ ${props.account.name} แล้ว`, life: 4000 })
        emit('changed')
      } catch (e) { fail(e) } finally { busy.value = false }
    },
  })
}

async function copy() {
  try { await navigator.clipboard?.writeText(temp.value); copied.value = true } catch { copied.value = false }
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <template v-if="allowed">
      <Button type="button" data-test="reset-password" :label="account.hasPassword ? 'รีเซ็ตรหัสผ่าน' : 'ออกรหัสชั่วคราว'" size="small" outlined :disabled="busy" @click="askPassword" />
      <Button v-if="account.twoFactorEnabled" type="button" data-test="reset-2fa" label="รีเซ็ต 2FA" size="small" severity="secondary" outlined :disabled="busy" @click="askTwoFactor" />
    </template>
    <span v-else class="text-xs text-2">{{ reason }}</span>

    <Dialog :visible="Boolean(temp)" modal header="รหัสผ่านชั่วคราว" :style="{ width: 'min(420px, 94vw)' }" :closable="false">
      <p class="text-sm">ของ {{ account.name }} · ชื่อผู้ใช้ <strong class="num">{{ account.username }}</strong></p>
      <p data-test="temp-password" class="temp num">{{ temp }}</p>
      <p class="text-sm text-2">แสดงครั้งเดียว ปิดหน้าต่างแล้วดูอีกไม่ได้ ส่งให้เจ้าของบัญชีด้วยตัวเองหรือทางช่องทางส่วนตัว</p>
      <template #footer>
        <Button type="button" :label="copied ? 'คัดลอกแล้ว' : 'คัดลอก'" severity="secondary" outlined @click="copy"><template #icon><IconCopy :size="16" class="mr-1" aria-hidden="true" /></template></Button>
        <Button type="button" data-test="temp-close" label="ส่งให้แล้ว ปิด" @click="temp = ''" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.temp { margin: 12px 0; padding: 12px; font-size: 1.5rem; letter-spacing: 0.12em; text-align: center; background: var(--surface-2); border-radius: var(--radius-control); user-select: all; }
</style>
