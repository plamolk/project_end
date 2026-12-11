<template>
  <div class="min-h-screen flex flex-col" style="background: var(--surface-2)">
    <div style="height: 4px; background: var(--brand-600)" aria-hidden="true" />
    <main id="main" class="flex-1 flex items-start sm:items-center justify-center px-4 py-8">
      <slot />
    </main>
  </div>
</template>
