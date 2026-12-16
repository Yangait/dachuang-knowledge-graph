<script setup lang="ts">
/** Segmented control used for the graph depth switch. */
interface Option { value: string | number; label: string }
defineProps<{
  options: readonly Option[]
  modelValue: string | number
  disabled?: boolean
  label?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>()
</script>

<template>
  <div class="seg" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="seg-btn"
      :aria-pressed="modelValue === option.value"
      :disabled="disabled"
      @click="emit('update:modelValue', option.value)"
    >{{ option.label }}</button>
  </div>
</template>

<style scoped>
.seg{display:flex;gap:2px;padding:3px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--bg)}
.seg-btn{
  height:30px;padding:0 16px;border:0;border-radius:var(--r-sm);
  background:transparent;color:var(--muted);font-size:var(--fs-sm);white-space:nowrap;
  transition:background-color var(--dur-fast) var(--ease),color var(--dur-fast) var(--ease);
}
.seg-btn:hover:not(:disabled){background:var(--hover);color:var(--text)}
.seg-btn[aria-pressed="true"]{background:var(--surface);color:var(--text);box-shadow:0 1px 2px rgba(16,24,40,.14)}
.seg-btn:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.seg-btn:disabled{opacity:.5}
@media(max-width:760px){
  .seg{order:0;width:auto;justify-content:flex-start;margin:0;padding:2px;background:transparent;border:0;gap:0}
  .seg-btn{flex:0 0 auto;height:30px;padding:0 10px;font-size:var(--fs-2xs)}
}
</style>
