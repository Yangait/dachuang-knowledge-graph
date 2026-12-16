<script setup lang="ts">
/** Inline text button that points at a knowledge node; parents listen to the native click. */
withDefaults(defineProps<{ nodeId: string; label: string; title?: string }>(), { title: '' })
</script>

<template>
  <button type="button" class="node-link" :data-node="nodeId" :title="title || label">{{ label }}</button>
</template>

<style scoped>
.node-link{
  padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;
  overflow-wrap:anywhere;cursor:pointer;text-underline-offset:3px;
}
.node-link:hover{color:var(--accent);text-decoration:underline}
.node-link:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
</style>
