<script setup lang="ts">
defineProps<{ name: 'sun' | 'help' | 'download' | 'panel' | 'fit' | 'plus' | 'minus' | 'close' }>()
const paths = {
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  help: 'M9.5 8.5a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 16v.1',
  download: 'M12 3v12m-4-4 4 4 4-4M5 16v5h14v-5',
  panel: 'M15 4v16', fit: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 8h8v8H8z',
  plus: 'M5 12h14M12 5v14', minus: 'M5 12h14', close: 'M6 6l12 12M6 18 18 6',
}
</script>
<template><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-[18px] w-[18px] shrink-0"><circle v-if="name === 'sun'" cx="12" cy="12" r="4"/><circle v-if="name === 'help'" cx="12" cy="12" r="9"/><rect v-if="name === 'panel'" x="3" y="4" width="18" height="16" rx="2"/><path :d="paths[name]"/></svg></template>
