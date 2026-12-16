<script setup lang="ts">
import type { KnowledgeData } from '../../graph/types'
import CourseDot from '../ui/CourseDot.vue'
import type { KnowledgeIndex } from './indexes'
defineProps<{ data: KnowledgeData; index: KnowledgeIndex }>()
const emit = defineEmits<{ scope: [ids: string[], context: { kind: 'theme'; id: string; label: string }] }>()
function themeCourses(ids: string[], index: KnowledgeIndex) {
  return [...new Set(ids.map(id => index.nodes.get(id)?.course).filter(course => !!course))]
}
</script>

<template>
  <div>
    <p class="theme-intro">沿一个问题，穿过不同课程。</p>
    <button v-for="theme in data.themes" :key="theme.id" type="button" :data-theme-scope="theme.id"
      class="theme-card" @click="emit('scope', theme.node_ids, { kind: 'theme', id: theme.id, label: theme.title })">
      <span class="theme-dots"><CourseDot v-for="course in themeCourses(theme.node_ids, index)" :key="course" :course="course" size="sm" /></span>
      <strong>{{ theme.title }}</strong>
    </button>
  </div>
</template>

<style scoped>
.theme-intro{margin:0 0 14px;font-size:var(--fs-xs);line-height:1.7;color:var(--muted)}
.theme-card{display:block;width:100%;padding:13px 0;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.theme-card:first-of-type{padding-top:0}
.theme-card:hover strong{color:var(--accent)}
.theme-card:focus-visible{outline:2px solid var(--focus);outline-offset:4px}
.theme-dots{display:flex;gap:4px;margin-bottom:6px}
.theme-card strong{display:block;font-size:var(--fs-md);font-weight:500}
</style>
