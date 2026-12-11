<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  suffix: { type: String, default: '' },
  hint: { type: String, default: '' },
  emphasis: { type: Boolean, default: false },
  aosDelay: { type: Number, default: 0 },
})
</script>

<template>
  <div class="card p-4 flex flex-col gap-1" :style="emphasis ? { borderColor: 'var(--brand-600)' } : {}" data-aos="fade-up" :data-aos-delay="aosDelay">
    <span class="text-sm text-2">{{ label }}</span>
    <span class="num leading-none" style="font-size: var(--fs-30); font-weight: 600" :style="emphasis ? { color: 'var(--brand-700)' } : {}">
      {{ value }}<span v-if="suffix" class="text-base text-2 font-normal ml-1">{{ suffix }}</span>
    </span>
    <span v-if="hint" class="text-xs text-2">{{ hint }}</span>
  </div>
</template>
