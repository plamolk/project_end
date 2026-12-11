<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <section class="card p-6">
    <h1 class="text-xl">{{ route.meta.title }}</h1>
    <p class="text-2 mt-2">หน้านี้กำลังพัฒนา</p>
  </section>
</template>
