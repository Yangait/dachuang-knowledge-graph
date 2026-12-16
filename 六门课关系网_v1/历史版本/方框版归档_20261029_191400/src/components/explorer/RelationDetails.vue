<script setup lang="ts">
import { computed } from 'vue'
import { ElButton } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import type { EdgeInfo, GraphState, KnowledgeData, KnowledgeNode } from '../../graph/types'
import { descendantIds, kindLabels, nodePath, type KnowledgeIndex } from './indexes'
import RelationList from './RelationList.vue'

const props = defineProps<{ data: KnowledgeData; index: KnowledgeIndex; state: GraphState | null; node: KnowledgeNode | null; edge: EdgeInfo | null }>()
const emit = defineEmits<{
  focus: [id: string]; neighbors: [id: string]; toggle: [id: string]; clear: []
  scope: [ids: string[], context: { kind: 'course' | 'module'; id: string; label: string }]
}>()
const group = computed(() => props.node?.kind === 'course' || props.node?.kind === 'module')
const children = computed(() => props.node ? props.index.children.get(props.node.id) ?? [] : [])
const related = computed(() => {
  if (!props.node) return []
  const id = props.node.id
  const scope = new Set(descendantIds(id, props.index.children))
  return props.data.relations.filter(relation => group.value
    ? scope.has(relation.source) || scope.has(relation.target)
    : relation.source === id || relation.target === id)
})
const path = computed(() => props.node ? nodePath(props.node.id, props.index, props.data).join(' / ') : '')
const expanded = computed(() => props.node ? props.state?.expandedIds.includes(props.node.id) ?? false : false)
function localScope() {
  const node = props.node
  if (!node) return
  if (node.kind === 'course' || node.kind === 'module') {
    emit('scope', descendantIds(node.id, props.index.children), { kind: node.kind, id: node.id, label: node.label })
  } else emit('neighbors', node.id)
}
</script>

<template>
  <div v-if="node" class="node-details" :data-selected-node="node.id">
    <p class="detail-path mb-4 mt-0 text-[11px] leading-5 text-[var(--muted)]">{{ path }}</p>
    <div class="mb-2 flex items-center gap-2 text-[11px] text-[var(--muted)]">
      <span class="course-dot" :style="{ background: `var(--${node.course})` }" />{{ index.courseLabels[node.course] }} · {{ kindLabels[node.kind] }}
    </div>
    <h2 class="detail-title mb-4 mt-0 text-[23px] font-medium leading-normal">{{ node.label }}</h2>
    <div class="detail-actions mb-6 flex flex-wrap gap-2">
      <ElButton type="primary" plain size="small" :data-local="node.id" @click="localScope">{{ group ? '只看这一部分' : '只看直接关系' }}</ElButton>
      <ElButton v-if="children.length && state?.scope.kind !== 'theme'" size="small" :data-expand="node.id" @click="emit('toggle', node.id)">{{ expanded ? '收起下级' : '展开下级' }}</ElButton>
      <ElButton size="small" data-clear @click="emit('clear')">取消选择</ElButton>
    </div>
    <template v-if="children.length">
      <h3 class="section-label mb-2 flex items-center justify-between border-t pt-4 text-xs font-medium">下级内容<span class="text-[11px] font-normal text-[var(--muted)]">{{ children.length }}</span></h3>
      <div class="child-list mb-4">
        <button v-for="child in children" :key="child.id" type="button" :data-node="child.id" class="child-link block w-full border-0 border-b py-2 text-left text-xs" @click="emit('focus', child.id)">{{ child.label }}</button>
      </div>
    </template>
    <h3 class="section-label mb-2 flex items-center justify-between border-t pt-4 text-xs font-medium">{{ group ? '全部相关知识关系' : '全部直接知识关系' }}<span class="text-[11px] font-normal text-[var(--muted)]">{{ related.length }} 条</span></h3>
    <p class="my-2 text-xs leading-6 text-[var(--muted)]">此列表包含当前画布筛选隐藏的关系。</p>
    <RelationList :relations="related" :data="data" :index="index" @focus="emit('focus', $event)" />
    <p v-if="!related.length" class="text-xs leading-6 text-[var(--muted)]">当前整理了层级归属，尚未添加独立的知识关系。</p>
  </div>
  <div v-else-if="edge" class="edge-details" :data-selected-edge="edge.id">
    <div class="mb-3 text-[11px] text-[var(--muted)]">{{ edge.kind === 'hierarchy' ? '层级归属' : edge.aggregated ? '聚合连接' : '知识关系' }}</div>
    <h2 class="edge-heading my-3 text-lg font-medium leading-8">
      <button class="node-link" type="button" @click="emit('focus', edge.source)">{{ index.nodes.get(edge.source)?.label ?? edge.source }}</button><br>
      <span class="text-[var(--muted)]">{{ edge.directed ? '↓' : edge.kind === 'hierarchy' ? '包含' : '↕' }}</span><br>
      <button class="node-link" type="button" @click="emit('focus', edge.target)">{{ index.nodes.get(edge.target)?.label ?? edge.target }}</button>
    </h2>
    <p v-if="edge.aggregated" class="text-xs leading-6 text-[var(--muted)]">此连接汇总 {{ edge.relations.length }} 条原始关系。各条关系的方向与条件见下方。</p>
    <p v-if="edge.kind === 'hierarchy'" class="text-xs leading-6 text-[var(--muted)]">这条线表示目录中的上下级归属。</p>
    <RelationList v-else :relations="edge.relations" :data="data" :index="index" @focus="emit('focus', $event)" />
  </div>
  <div v-else class="detail-empty py-2 text-[13px] leading-7 text-[var(--muted)]">
    <svg class="mb-5 mt-2 h-[70px] w-[70px] text-[var(--border)]" viewBox="0 0 70 70" aria-hidden="true"><path d="m15 49 20-33 22 29-42 4m20-33 1 39" stroke="currentColor" fill="none"/><g fill="var(--surface)" stroke="currentColor" stroke-width="2"><circle cx="15" cy="49" r="5"/><circle cx="35" cy="16" r="7"/><circle cx="57" cy="45" r="5"/><circle cx="36" cy="55" r="4"/></g></svg>
    点击画布中的节点，查看它与其他知识点的联系。<br>点击连线，查看具体关系与依据。
  </div>
</template>

<style scoped>
.detail-path,.detail-title,.edge-heading{overflow-wrap:anywhere}
.course-dot{width:7px;height:7px;flex:none;border-radius:50%}
.detail-actions :deep(.el-button + .el-button){margin-left:0}
.detail-actions :deep(.el-button){min-height:30px;font-size:12px}
.section-label{border-color:var(--line)}
.child-link{background:none;border-bottom:1px solid var(--line);color:var(--muted);font:inherit;font-size:12px;cursor:pointer}
.child-link:hover,.node-link:hover{color:var(--accent)}
.node-link{padding:0;background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-align:left;overflow-wrap:anywhere}
.child-link:focus-visible,.node-link:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
</style>
