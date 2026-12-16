<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ElTree, type TreeInstance } from 'element-plus'
import 'element-plus/es/components/tree/style/css'
import 'element-plus/es/components/icon/style/css'
import type { CourseId, KnowledgeData, KnowledgeNode } from '../../graph/types'
import type { KnowledgeIndex } from './indexes'

const props = defineProps<{ data: KnowledgeData; index: KnowledgeIndex; selectedId: string | null }>()
const emit = defineEmits<{ focus: [id: string] }>()
interface TreeEntry { id: string; label: string; kind: string; course?: CourseId; count?: number; children: TreeEntry[] }
const tree = ref<TreeInstance>()
const roots = computed<TreeEntry[]>(() => {
  const nodeEntry = (node: KnowledgeNode): TreeEntry => ({
    id: node.id, label: node.label, kind: node.kind, course: node.course,
    count: node.kind === 'course' ? props.data.nodes.filter(point => point.course === node.course && point.kind !== 'module').length : undefined,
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
</script>

<template>
  <div class="tree-pane">
    <div class="overview-numbers mb-5 flex gap-6 border-b pb-5">
      <div><strong>{{ data.stats.knowledge_points }}</strong><span>知识点</span></div>
      <div><strong>{{ data.stats.semantic_relations }}</strong><span>知识关系</span></div>
      <div><strong>{{ data.stats.cross_course_relations }}</strong><span>跨课关系</span></div>
    </div>
    <p class="mb-4 mt-0 text-xs leading-6 text-[var(--muted)]">展开目录查看知识归属；点击名称，定位它在关系网中的连接。</p>
    <ElTree ref="tree" :data="roots" node-key="id" :default-expanded-keys="expandedDomains" :expand-on-click-node="false"
      :current-node-key="selectedId ?? undefined" :indent="15" highlight-current aria-label="六门课程的知识层级"
      class="knowledge-tree">
      <template #default="{ data: entry }">
        <span v-if="entry.kind === 'domain'" class="domain-label text-[11px] text-[var(--subtle)]">{{ entry.label }}</span>
        <button v-else type="button" :data-node="entry.id" class="tree-focus flex min-w-0 flex-1 items-center gap-2 rounded px-1 py-2 text-left"
          :title="entry.label" @click.stop="emit('focus', entry.id)">
          <span class="course-dot" :style="{ background: `var(--${entry.course})` }" />
          <span class="min-w-0 flex-1 truncate">{{ entry.label }}</span>
          <span v-if="entry.count !== undefined" class="text-[10px] tabular-nums text-[var(--subtle)]">{{ entry.count }}</span>
        </button>
      </template>
    </ElTree>
  </div>
</template>

<style scoped>
.overview-numbers{border-color:var(--line)}
.overview-numbers strong{display:block;font-size:23px;font-weight:450;line-height:1.3;font-variant-numeric:tabular-nums}
.overview-numbers span{font-size:11px;color:var(--muted)}
.knowledge-tree{background:transparent;color:var(--text);--el-tree-node-hover-bg-color:var(--hover);--el-tree-text-color:var(--text);--el-tree-expand-icon-color:var(--muted)}
.knowledge-tree :deep(.el-tree-node__content){height:auto;min-height:39px;border-radius:5px}
.knowledge-tree :deep(.el-tree-node.is-current > .el-tree-node__content){background:var(--accent-bg);color:var(--accent)}
.knowledge-tree :deep(.el-tree-node:focus > .el-tree-node__content){background:var(--hover)}
.knowledge-tree :deep(.el-tree-node__expand-icon){padding:6px}
.knowledge-tree :deep(> .el-tree-node){margin-top:14px}
.tree-focus{font:inherit;font-size:12px;line-height:1.7;border:0;color:inherit;background:none;cursor:pointer}
.tree-focus:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.course-dot{width:6px;height:6px;border-radius:50%;flex:none}
.domain-label{padding:4px 0}
</style>
