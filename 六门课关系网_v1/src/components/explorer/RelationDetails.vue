<script setup lang="ts">
import { computed } from 'vue'
import type { EdgeInfo, GraphState, KnowledgeData, KnowledgeNode } from '../../graph/types'
import BaseButton from '../ui/BaseButton.vue'
import CourseDot from '../ui/CourseDot.vue'
import NodeLink from '../ui/NodeLink.vue'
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
    <p class="detail-path">{{ path }}</p>
    <div class="detail-meta"><CourseDot :course="node.course" />{{ index.courseLabels[node.course] }} · {{ kindLabels[node.kind] }}</div>
    <h2 class="detail-title">{{ node.label }}</h2>
    <div class="detail-actions">
      <BaseButton variant="solid" size="sm" :data-local="node.id" @click="localScope">{{ group ? '只看这一部分' : '只看直接关系' }}</BaseButton>
      <BaseButton v-if="children.length" variant="outline" size="sm" :data-expand="node.id" @click="emit('toggle', node.id)">{{ expanded ? '收起下级' : '展开下级' }}</BaseButton>
      <BaseButton variant="plain" size="sm" data-clear @click="emit('clear')">取消选择</BaseButton>
    </div>
    <template v-if="children.length">
      <h3 class="section-label">下级内容</h3>
      <div class="child-list">
        <button v-for="child in children" :key="child.id" type="button" :data-node="child.id" class="child-link" @click="emit('focus', child.id)">{{ child.label }}</button>
      </div>
    </template>
    <h3 class="section-label">{{ group ? '全部相关知识关系' : '全部直接知识关系' }}</h3>
    <RelationList :relations="related" :data="data" :index="index" @focus="emit('focus', $event)" />
    <p v-if="!related.length" class="section-note">当前整理了层级归属，尚未添加独立的知识关系。</p>
  </div>
  <div v-else-if="edge" class="edge-details" :data-selected-edge="edge.id">
    <div class="detail-meta">{{ edge.kind === 'hierarchy' ? '层级归属' : edge.aggregated ? '聚合连接' : '知识关系' }}</div>
    <h2 class="edge-heading">
      <NodeLink :node-id="edge.source" :label="index.nodes.get(edge.source)?.label ?? edge.source" @click="emit('focus', edge.source)" />
      <span class="edge-arrow">{{ edge.directed ? '↓' : edge.kind === 'hierarchy' ? '包含' : '↕' }}</span>
      <NodeLink :node-id="edge.target" :label="index.nodes.get(edge.target)?.label ?? edge.target" @click="emit('focus', edge.target)" />
    </h2>
    <p v-if="edge.aggregated" class="section-note">此连接聚合了多条原始关系，方向与条件见下方。</p>
    <p v-if="edge.kind === 'hierarchy'" class="section-note">这条线表示目录中的上下级归属。</p>
    <RelationList v-else :relations="edge.relations" :data="data" :index="index" @focus="emit('focus', $event)" />
  </div>
  <div v-else class="detail-empty">
    <svg class="empty-art" viewBox="0 0 70 70" aria-hidden="true"><path d="m15 49 20-33 22 29-42 4m20-33 1 39" stroke="currentColor" fill="none"/><g fill="var(--surface)" stroke="currentColor" stroke-width="2"><circle cx="15" cy="49" r="5"/><circle cx="35" cy="16" r="7"/><circle cx="57" cy="45" r="5"/><circle cx="36" cy="55" r="4"/></g></svg>
    点击画布中的节点，查看它与其他知识点的联系。<br>点击连线，查看具体关系与方向。
  </div>
</template>

<style scoped>
.detail-path{overflow-wrap:anywhere;margin:0 0 12px;font-size:var(--fs-2xs);line-height:1.6;color:var(--muted)}
.detail-meta{display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:var(--fs-2xs);color:var(--muted)}
.detail-title{overflow-wrap:anywhere;margin:0 0 14px;font-size:var(--fs-xl);font-weight:500;line-height:1.35}
.detail-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px}
.section-label{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;padding-top:14px;border-top:1px solid var(--line);font-size:var(--fs-xs);font-weight:500}
.section-label span{font-size:var(--fs-2xs);font-weight:400;color:var(--muted)}
.section-note{margin:6px 0;font-size:var(--fs-2xs);line-height:1.6;color:var(--muted)}
.child-list{margin-bottom:14px}
.child-link{display:block;width:100%;padding:7px 0;border:0;border-bottom:1px solid var(--line);background:none;color:var(--muted);font:inherit;font-size:var(--fs-xs);text-align:left;cursor:pointer}
.child-link:hover{color:var(--accent)}
.child-link:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.edge-heading{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin:10px 0 14px;font-size:var(--fs-lg);font-weight:500;line-height:1.5;overflow-wrap:anywhere}
.edge-arrow{font-size:var(--fs-sm);color:var(--muted)}
.detail-empty{padding:4px 0;font-size:var(--fs-sm);line-height:1.9;color:var(--muted)}
.empty-art{width:64px;height:64px;margin:8px 0 18px;color:var(--border)}
</style>
