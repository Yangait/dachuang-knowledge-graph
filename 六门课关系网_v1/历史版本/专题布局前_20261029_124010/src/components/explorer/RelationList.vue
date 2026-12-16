<script setup lang="ts">
import type { KnowledgeData, Relation } from '../../graph/types'
import { safeSourceUrl, type KnowledgeIndex } from './indexes'
defineProps<{ relations: Relation[]; data: KnowledgeData; index: KnowledgeIndex }>()
const emit = defineEmits<{ focus: [id: string] }>()
</script>

<template>
  <div class="relation-list">
    <article v-for="relation in relations" :key="relation.id" class="relation border-b py-4" :data-relation="relation.id">
      <div class="flex items-start gap-2 text-xs leading-6">
        <button type="button" class="node-link" :data-node="relation.source" @click="emit('focus', relation.source)">{{ index.nodes.get(relation.source)?.label ?? relation.source }}</button>
        <span class="shrink-0 text-[var(--subtle)]" aria-hidden="true">{{ relation.directed ? '→' : '↔' }}</span>
        <span class="sr-only">{{ relation.directed ? '指向' : '与' }}</span>
        <button type="button" class="node-link" :data-node="relation.target" @click="emit('focus', relation.target)">{{ index.nodes.get(relation.target)?.label ?? relation.target }}</button>
      </div>
      <p class="mb-0 mt-2 text-xs leading-6">
        <span class="relation-kind mr-1 inline-block rounded border px-1 text-[10px] leading-4 text-[var(--muted)]">{{ data.relation_types[relation.type] ?? relation.type }}{{ relation.cross_course ? ' · 跨课' : '' }}</span>
        {{ relation.label }}
      </p>
      <p v-if="relation.condition" class="mb-0 mt-2 text-[11px] leading-5 text-[var(--muted)]">条件：{{ relation.condition }}</p>
      <details v-if="relation.source_refs.length" class="sources mt-2 text-[11px] text-[var(--muted)]">
        <summary class="cursor-pointer">查看依据 · {{ new Set(relation.source_refs).size }}</summary>
        <template v-for="id in [...new Set(relation.source_refs)]" :key="id">
          <a v-if="index.sources.get(id) && safeSourceUrl(index.sources.get(id)!.url)" :href="safeSourceUrl(index.sources.get(id)!.url)" target="_blank" rel="noopener noreferrer" class="mt-2 block leading-5 text-[var(--accent)]">
            {{ index.sources.get(id)!.title }} ↗
          </a>
          <span v-else class="mt-2 block leading-5">{{ index.sources.get(id)?.title ?? id }}（来源地址不可用）</span>
        </template>
      </details>
    </article>
  </div>
</template>

<style scoped>
.relation,.relation-kind{border-color:var(--line)}
.relation-kind{border-color:var(--border)}
.node-link{padding:0;text-align:left;background:none;border:0;color:inherit;font:inherit;overflow-wrap:anywhere;cursor:pointer}
.node-link:hover{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.node-link:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.sources a{overflow-wrap:anywhere;text-underline-offset:3px}
.sources summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
</style>
