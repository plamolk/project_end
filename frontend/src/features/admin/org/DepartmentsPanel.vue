<script setup>
import { ref } from 'vue'
import { IconPlus, IconAlertTriangle } from '@tabler/icons-vue'

const props = defineProps({ departments: { type: Array, required: true }, unassigned: { type: Number, default: 0 }, error: { type: String, default: '' } })
const emit = defineEmits(['save'])
const newName = ref('')
const renaming = ref(null)
const renameText = ref('')
function add() {
  if (!newName.value.trim()) return
  emit('save', { name: newName.value })
  newName.value = ''
}
function startRename(d) { renaming.value = d.id; renameText.value = d.name }
function commitRename(d) {
  if (renameText.value.trim() && renameText.value !== d.name) emit('save', { id: d.id, name: renameText.value, headUserId: d.headUserId })
  renaming.value = null
}
</script>

<template>
  <section class="card p-5 sm:p-6" aria-labelledby="dept-title">
    <h2 id="dept-title" class="text-lg font-semibold">แผนกและหัวหน้าแผนก</h2>
    <p class="text-sm text-2 mt-1">หัวหน้าแผนกเป็นผู้ประเมินของครูในแผนก · การเปลี่ยนมีผลกับรอบที่เปิดหลังจากนี้ รอบที่เปิดอยู่ใช้รายชื่อ ณ วันเปิดรอบ</p>
    <p v-if="unassigned" class="flex items-center gap-2 text-sm mt-3 p-3 rounded-md" style="background: var(--warning-50); color: var(--warning-700)"><IconAlertTriangle :size="18" aria-hidden="true" />มีครูที่ยังไม่มีแผนก {{ unassigned }} คน ตั้งแผนกได้ที่หน้าผู้ใช้และบทบาท</p>
    <div class="overflow-x-auto mt-4">
      <table class="w-full text-sm" style="border-collapse: collapse; min-width: 520px">
        <caption class="sr-only">แผนกและหัวหน้าแผนก</caption>
        <thead><tr style="background: var(--surface-2)"><th scope="col" class="px-3 py-2 text-left">แผนก</th><th scope="col" class="px-3 py-2 text-left">หัวหน้าแผนก</th><th scope="col" class="px-3 py-2 text-right">จำนวนครู</th></tr></thead>
        <tbody>
          <tr v-for="d in departments" :key="d.id" style="border-top: 1px solid var(--line)">
            <td class="px-3 py-2">
              <input v-if="renaming === d.id" v-model="renameText" class="text-input" :aria-label="`ชื่อแผนก ${d.name}`" @keydown.enter.prevent="commitRename(d)" @blur="commitRename(d)" />
              <button v-else type="button" class="link" :aria-label="`เปลี่ยนชื่อแผนก ${d.name}`" @click="startRename(d)">{{ d.name }}</button>
            </td>
            <td class="px-3 py-2">
              <label :for="`head-${d.id}`" class="sr-only">หัวหน้าแผนก{{ d.name }}</label>
              <select :id="`head-${d.id}`" :data-test="`head-${d.id}`" class="text-input" :value="d.headUserId || ''" @change="emit('save', { id: d.id, name: d.name, headUserId: $event.target.value || null })">
                <option value="">ยังไม่มีหัวหน้า</option>
                <option v-for="m in d.members" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </td>
            <td class="px-3 py-2 text-right num">{{ d.teacherCount }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="error" class="text-sm mt-2" style="color: var(--brand-700)" role="alert">{{ error }}</p>
    <form class="flex gap-2 mt-4" @submit.prevent="add">
      <label for="new-dept" class="sr-only">ชื่อแผนกใหม่</label>
      <input id="new-dept" v-model="newName" class="text-input flex-1 min-w-0" placeholder="ชื่อแผนกใหม่" />
      <button type="submit" class="btn"><IconPlus :size="18" aria-hidden="true" />เพิ่มแผนก</button>
    </form>
  </section>
</template>

<style scoped>
.text-input { min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); font: inherit; background: #fff; width: 100%; }
.link { min-height: 44px; text-align: left; color: var(--ink); text-decoration: underline dotted; text-underline-offset: 3px; }
.btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-control); background: #fff; white-space: nowrap; }
</style>
