<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { TreeInstance } from 'element-plus'
import type { CourseId, KnowledgeData, KnowledgeNode } from '../../graph/types'
import CourseDot from '../ui/CourseDot.vue'
import type { KnowledgeIndex } from './indexes'

const props = defineProps<{ data: KnowledgeData; index: KnowledgeIndex; selectedId: string | null }>()
const emit = defineEmits<{ focus: [id: string] }>()
interface TreeEntry { id: string; label: string; kind: string; course?: CourseId; children: TreeEntry[] }
const tree = ref<TreeInstance>()
const roots = computed<TreeEntry[]>(() => {
  const nodeEntry = (node: KnowledgeNode): TreeEntry => ({
    id: node.id, label: node.label, kind: node.kind, course: node.course,
    children: (props.index.children.get(node.id) ?? []).map(nodeEntry),
  })
  return props.data.domains.map(domain => ({
    id: `domain.${domain.id}`, label: domain.label, kind: 'domain',
    children: props.data.courses.filter(course => course.domain === domain.id)
      .map(course => props.index.nodes.get(`course.${course.id}`)).filter((node): node is KnowledgeNode => !!node).map(nodeEntry),
  }))
})
const expandedDomains = computed(() => props.data.domains.map(domain => `domain.${domain.id}`))
watch(() => props.selectedId, async id => {
  await nextTick()
  tree.value?.setCurrentKey(id ?? undefined)
  if (!id) return
  let ancestor = tree.value?.getNode(id)?.parent
  while (ancestor && ancestor.level > 0) { ancestor.expanded = true; ancestor = ancestor.parent }
}, { immediate: true })

/** Roving arrow-key navigation across the rendered rows (Tab still enters and leaves the tree). */
function onRowKeydown(event: KeyboardEvent, id: string) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const treeRoot = (event.currentTarget as HTMLElement).closest('.knowledge-tree')
  const rows = [...(treeRoot?.querySelectorAll<HTMLElement>('.tree-focus') ?? [])]
  const index = rows.findIndex(row => row.dataset.node === id)
  if (index < 0) return
  event.preventDefault()
  const next = event.key === 'Home' ? 0
    : event.key === 'End' ? rows.length - 1
    : index + (event.key === 'ArrowDown' ? 1 : -1)
  rows[Math.max(0, Math.min(rows.length - 1, next))]?.focus()
}
</script>

<template>
  <div class="tree-pane">
    <p class="mb-3 mt-0 text-xs leading-5 text-[var(--muted)]">展开查看层级；点击名称定位节点。</p>
    <ElTree ref="tree" :data="roots" node-key="id" :default-expanded-keys="expandedDomains" :expand-on-click-node="false"
      :current-node-key="selectedId ?? undefined" :indent="14" highlight-current aria-label="二十六门课程的知识层级"
      class="knowledge-tree">
      <template #default="{ data: entry }">
        <span v-if="entry.kind === 'domain'" class="domain-label">{{ entry.label }}</span>
        <button v-else type="button" :data-node="entry.id" class="tree-focus"
          :aria-current="entry.id === selectedId ? 'true' : undefined" aria-keyshortcuts="ArrowUp ArrowDown Home End"
          :title="entry.label" @keydown="onRowKeydown($event, entry.id)" @click.stop="emit('focus', entry.id)">
          <CourseDot :course="entry.course" size="sm" />
          <span class="tree-focus__label">{{ entry.label }}</span>
        </button>
      </template>
    </ElTree>
  </div>
</template>

<style scoped>
.knowledge-tree{background:transparent;color:var(--text);--el-tree-node-hover-bg-color:var(--hover);--el-tree-text-color:var(--text);--el-tree-expand-icon-color:var(--muted)}
.knowledge-tree :deep(.el-tree-node__content){height:auto;min-height:37px;border-radius:var(--r-sm)}
.knowledge-tree :deep(.el-tree-node.is-current > .el-tree-node__content){background:var(--accent-bg);color:var(--accent)}
.knowledge-tree :deep(.el-tree-node__content:focus-visible){outline:2px solid var(--focus);outline-offset:-2px}
.knowledge-tree :deep(.el-tree-node__expand-icon){padding:6px;color:var(--muted)}
.knowledge-tree :deep(> .el-tree-node){margin-top:12px}
.tree-focus{
  display:flex;align-items:center;gap:8px;flex:1;min-width:0;
  padding:4px 6px;border:0;border-radius:var(--r-sm);background:none;
  color:inherit;font:inherit;font-size:var(--fs-xs);line-height:1.7;text-align:left;
}
.tree-focus:hover{color:var(--accent)}
.tree-focus:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
.tree-focus__label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.domain-label{padding:4px 0;font-size:var(--fs-2xs);color:var(--subtle)}
</style>
