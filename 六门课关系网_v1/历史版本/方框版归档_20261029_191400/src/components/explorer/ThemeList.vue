<script setup lang="ts">
import type { KnowledgeData } from '../../graph/types'
import type { KnowledgeIndex } from './indexes'
defineProps<{ data: KnowledgeData; index: KnowledgeIndex }>()
const emit = defineEmits<{ scope: [ids: string[], context: { kind: 'theme'; id: string; label: string }] }>()
function themeCourses(ids: string[], index: KnowledgeIndex) {
  return [...new Set(ids.map(id => index.nodes.get(id)?.course).filter(course => !!course))]
}
</script>

<template>
  <div>
    <p class="mb-5 mt-0 text-xs leading-6 text-[var(--muted)]">沿一个问题，穿过不同课程。</p>
    <button v-for="theme in data.themes" :key="theme.id" type="button" :data-theme-scope="theme.id"
      class="theme-card block w-full border-0 border-b py-4 text-left"
      @click="emit('scope', theme.node_ids, { kind: 'theme', id: theme.id, label: theme.title })">
      <span class="flex items-center gap-2 text-[11px] text-[var(--subtle)]">
        <span class="flex gap-1"><span v-for="course in themeCourses(theme.node_ids, index)" :key="course" class="course-dot" :style="{ background: `var(--${course})` }" /></span>
        {{ themeCourses(theme.node_ids, index).length }} 门课 · {{ theme.node_ids.length }} 个节点
      </span>
      <strong class="my-2 block text-sm font-medium">{{ theme.title }}</strong>
      <span class="block text-xs leading-6 text-[var(--muted)]">{{ theme.note }}</span>
    </button>
  </div>
</template>

<style scoped>
.theme-card{background:transparent;border-bottom:1px solid var(--line);color:var(--text);font:inherit;cursor:pointer}
.theme-card:first-of-type{padding-top:0}
.theme-card:hover strong{color:var(--accent)}
.theme-card:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
.course-dot{display:inline-block;width:6px;height:6px;flex:none;border-radius:50%}
</style>
