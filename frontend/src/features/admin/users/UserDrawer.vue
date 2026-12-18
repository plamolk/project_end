<script setup>
import { computed, ref, watch } from 'vue'
import Drawer from 'primevue/drawer'
import Button from 'primevue/button'
import { useConfirm } from 'primevue/useconfirm'
import { ROLE_LABELS, ROLE_DESCRIPTIONS, STANDING_LABELS, STANDING_ORDER, POSITION_LABELS, USER_TYPE_LABELS } from '@/constants/labels'
import StatusBadge from '@/components/StatusBadge.vue'
import api from '@/api'
import AccountResetActions from '@/features/hr/accounts/AccountResetActions.vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  user: { type: Object, default: null },
  departments: { type: Array, default: () => [] },
  error: { type: String, default: '' },
  pending: { type: Boolean, default: false },
})
const emit = defineEmits(['update:visible', 'save', 'disable', 'enable'])
const confirm = useConfirm()
const form = ref(null)
watch(() => [props.visible, props.user], () => {
  if (props.visible && props.user) form.value = JSON.parse(JSON.stringify({ type: 'internal', roles: [], departmentId: '', standing: '', org: '', ...props.user }))
}, { immediate: true })
const isNew = computed(() => !props.user?.id)
const account = ref(null)
async function loadAccount() {
  account.value = null
  if (!props.visible || !props.user?.id) return
  try { account.value = await api.auth.getAccount(props.user.id) } catch { account.value = null }
}
watch(() => [props.visible, props.user?.id], loadAccount, { immediate: true })
const ROLE_ORDER = ['teacher', 'evaluator', 'hr', 'admin']
function toggleRole(role, on) {
  const s = new Set(form.value.roles)
  on ? s.add(role) : s.delete(role)
  form.value.roles = ROLE_ORDER.filter((r) => s.has(r))
}
function askDisable() {
  confirm.require({
    header: 'ปิดบัญชี',
    message: `ปิดบัญชีของ ${form.value.name} ผู้ใช้จะเข้าสู่ระบบไม่ได้ แต่ผลการประเมินย้อนหลังยังอยู่ครบ`,
    acceptLabel: 'ปิดบัญชี',
    rejectLabel: 'ยกเลิก',
    acceptClass: 'p-button-danger',
    accept: () => emit('disable', form.value),
  })
}
</script>

<template>
  <Drawer :visible="visible" position="right" :header="isNew ? 'เพิ่มผู้ใช้' : 'แก้ไขผู้ใช้'" :style="{ width: 'min(480px, 100vw)' }" @update:visible="emit('update:visible', $event)">
    <form v-if="form" data-test="user-drawer" class="flex flex-col gap-4" @submit.prevent="emit('save', form)">
      <div v-if="!isNew" class="flex items-center gap-2"><span class="text-sm text-2">สถานะบัญชี</span><StatusBadge kind="account" :value="form.status" /></div>
      <fieldset class="border-0 p-0 m-0">
        <legend class="font-semibold text-sm mb-1">ประเภท</legend>
        <div class="flex flex-wrap gap-2">
          <label v-for="t in ['internal', 'external']" :key="t" class="choice" :class="{ on: form.type === t }"><input v-model="form.type" type="radio" name="user-type" class="sr-only" :value="t" />{{ USER_TYPE_LABELS[t] }}</label>
        </div>
      </fieldset>
      <label class="field"><span>ชื่อ-สกุล</span><input v-model="form.name" data-test="user-name" type="text" class="text-input" required /></label>
      <label class="field"><span>อีเมล</span><input v-model="form.email" data-test="user-email" type="email" class="text-input" required /><small class="text-2">{{ isNew ? 'ชื่อผู้ใช้สร้างจากส่วนหน้า @ ของอีเมล · ออกรหัสผ่านชั่วคราวได้หลังบันทึก' : 'อีเมลติดต่อ · เปลี่ยนอีเมลแล้วชื่อผู้ใช้ยังเหมือนเดิม' }}</small></label>
      <label v-if="form.type === 'internal'" class="field"><span>แผนก</span>
        <select v-model="form.departmentId" class="text-input"><option value="">ไม่มีแผนก</option><option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option></select>
      </label>
      <label v-else class="field"><span>หน่วยงาน</span><input v-model="form.org" type="text" class="text-input" placeholder="หน่วยงานต้นสังกัด" /></label>

      <fieldset class="border-0 p-0 m-0">
        <legend class="font-semibold text-sm mb-1">บทบาท (เลือกได้หลายอย่าง)</legend>
        <label v-for="r in ROLE_ORDER" :key="r" class="role" :class="{ off: form.type === 'external' && r !== 'evaluator' }">
          <input type="checkbox" :data-test="`role-${r}`" :checked="form.roles.includes(r)" :disabled="form.type === 'external' && r !== 'evaluator'" @change="toggleRole(r, $event.target.checked)" />
          <span><span class="block font-medium">{{ ROLE_LABELS[r] }}</span><span class="block text-xs text-2">{{ ROLE_DESCRIPTIONS[r] }}</span></span>
        </label>
      </fieldset>
      <label v-if="form.roles.includes('teacher')" class="field"><span>วิทยฐานะ</span>
        <select v-model="form.standing" class="text-input"><option value="">เลือกวิทยฐานะ</option><option v-for="s in STANDING_ORDER" :key="s" :value="s">{{ STANDING_LABELS[s] }}</option></select>
      </label>

      <div v-if="!isNew" class="field">
        <span>ตำแหน่ง</span>
        <span v-if="form.positions?.length" class="flex flex-wrap gap-1"><span v-for="p in form.positions" :key="p" class="badge">{{ POSITION_LABELS[p] }}</span></span>
        <span v-else class="text-sm text-2">ไม่มีตำแหน่ง</span>
        <small class="text-2">หัวหน้าแผนกตั้งที่หน้าแผนกและระบบ · ผู้อำนวยการตั้งที่หน้าค่าเริ่มต้นกรรมการของงานบุคลากร</small>
      </div>
      <div v-if="!isNew && account" class="field" data-test="user-account">
        <span>การเข้าสู่ระบบ</span>
        <span class="text-sm" data-test="user-username">ชื่อผู้ใช้ <strong class="num">{{ account.username }}</strong> · {{ !account.hasPassword ? 'ยังไม่มีรหัสผ่าน' : account.mustChangePassword ? 'รอตั้งรหัสผ่านใหม่' : 'มีรหัสผ่านแล้ว' }} · {{ account.twoFactorEnabled ? 'เปิดใช้ 2FA แล้ว' : 'ยังไม่ได้ตั้ง 2FA' }}</span>
        <AccountResetActions :account="account" @changed="loadAccount" />
      </div>
      <p v-if="error" class="text-sm" style="color: var(--brand-700)" role="alert">{{ error }}</p>

      <div class="flex flex-col gap-2 pt-2" style="border-top: 1px solid var(--line)">
        <div class="flex justify-end"><Button type="submit" data-test="user-save" label="บันทึก" :loading="pending" /></div>
        <template v-if="!isNew">
          <Button v-if="form.status !== 'disabled'" type="button" data-test="user-disable" label="ปิดบัญชี" severity="danger" outlined @click="askDisable" />
          <Button v-else type="button" label="เปิดบัญชีอีกครั้ง" severity="secondary" outlined @click="emit('enable', form)" />
          <p class="text-xs text-2">ปิดบัญชีแทนการลบ เพื่อเก็บผลย้อนหลัง</p>
        </template>
      </div>
    </form>
  </Drawer>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-14); }
.field > span:first-child { font-weight: 600; }
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.choice { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); cursor: pointer; font-size: var(--fs-14); }
.choice.on { border-color: var(--brand-600); background: var(--brand-50); color: var(--brand-700); font-weight: 600; }
.choice:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.role { display: flex; align-items: flex-start; gap: 10px; padding: 8px 0; cursor: pointer; }
.role.off { opacity: 0.5; cursor: default; }
.role input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--brand-600); flex-shrink: 0; }
.badge { font-size: var(--fs-12); padding: 2px 8px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--line); }
</style>
