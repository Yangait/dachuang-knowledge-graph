<script setup lang="ts">
/** Small course colour marker used by legends, tree rows and search results. */
import type { CourseId } from '../../graph/types'
withDefaults(defineProps<{ course?: CourseId; size?: 'sm' | 'md' }>(), { size: 'md' })
</script>

<template>
  <span class="dot" :class="`dot--${size}`" :style="course ? { background: `var(--${course})` } : undefined" aria-hidden="true" />
</template>

<style scoped>
.dot{display:inline-block;flex:none;border-radius:var(--r-full);background:var(--subtle)}
.dot--sm{width:6px;height:6px}
.dot--md{width:7px;height:7px}
</style>
