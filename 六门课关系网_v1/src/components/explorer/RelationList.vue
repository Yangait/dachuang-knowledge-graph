<script setup lang="ts">
import type { KnowledgeData, Relation } from '../../graph/types'
import NodeLink from '../ui/NodeLink.vue'
import type { KnowledgeIndex } from './indexes'
defineProps<{ relations: Relation[]; data: KnowledgeData; index: KnowledgeIndex }>()
const emit = defineEmits<{ focus: [id: string] }>()
</script>

<template>
  <div class="relation-list">
    <article v-for="relation in relations" :key="relation.id" class="relation" :data-relation="relation.id">
      <div class="relation-head">
        <NodeLink :node-id="relation.source" :label="index.nodes.get(relation.source)?.label ?? relation.source" @click="emit('focus', relation.source)" />
        <span class="direction" aria-hidden="true">{{ relation.directed ? '→' : '↔' }}</span>
        <span class="sr-only">{{ relation.directed ? '指向' : '与' }}</span>
        <NodeLink :node-id="relation.target" :label="index.nodes.get(relation.target)?.label ?? relation.target" @click="emit('focus', relation.target)" />
      </div>
      <p class="relation-text">
        <span class="relation-kind">{{ data.relation_types[relation.type] ?? relation.type }}{{ relation.cross_course ? ' · 跨课' : '' }}</span>
        {{ relation.label }}
      </p>
      <p v-if="relation.condition" class="relation-note">条件：{{ relation.condition }}</p>
    </article>
  </div>
</template>

<style scoped>
.relation{padding:14px 0;border-bottom:1px solid var(--line)}
.relation-head{display:flex;align-items:flex-start;gap:6px;font-size:var(--fs-xs);line-height:1.7}
.direction{flex:none;color:var(--subtle)}
.relation-text{margin:6px 0 0;font-size:var(--fs-xs);line-height:1.7}
.relation-kind{display:inline-block;margin-right:5px;padding:0 4px;border:1px solid var(--border);border-radius:var(--r-sm);font-size:10px;line-height:16px;color:var(--muted);white-space:nowrap}
.relation-note{margin:6px 0 0;font-size:var(--fs-2xs);line-height:1.6;color:var(--muted)}
</style>
