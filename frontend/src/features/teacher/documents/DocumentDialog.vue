<script setup>
import Dialog from 'primevue/dialog'
import DocumentExport from './DocumentExport.vue'

defineProps({
  visible: { type: Boolean, default: false },
  header: { type: String, required: true },
  types: { type: Array, required: true },
  roundId: { type: String, default: undefined },
  fiscalYear: { type: Number, default: undefined },
})
const emit = defineEmits(['update:visible'])
</script>

<template>
  <Dialog :visible="visible" modal :header="header" :style="{ width: 'min(1100px, 96vw)' }" :breakpoints="{ '640px': '100vw' }" :draggable="false" @update:visible="emit('update:visible', $event)">
    <DocumentExport v-if="visible" :types="types" :round-id="roundId" :fiscal-year="fiscalYear" />
  </Dialog>
</template>
