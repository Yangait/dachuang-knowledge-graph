<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { EdgeInfo, GraphState, KnowledgeData, KnowledgeNode } from '../graph/types'
import BaseButton from './ui/BaseButton.vue'
import { buildKnowledgeIndex } from './explorer/indexes'
import KnowledgeSearch from './explorer/KnowledgeSearch.vue'
import KnowledgeTree from './explorer/KnowledgeTree.vue'
import ThemeList from './explorer/ThemeList.vue'
import RelationDetails from './explorer/RelationDetails.vue'

const props = defineProps<{
  data: KnowledgeData; state: GraphState | null; selectedNode: KnowledgeNode | null
  selectedEdge: EdgeInfo | null; mobile: boolean
}>()
const emit = defineEmits<{
  focus: [id: string]; course: [id: string]; neighbors: [id: string]; toggle: [id: string]
  scope: [ids: string[], context: { kind: 'course' | 'module' | 'theme'; id: string; label: string }]
  clear: []; close: []
}>()
const search = ref<InstanceType<typeof KnowledgeSearch>>()
const panel = ref<HTMLElement>()
const tab = ref('tree')
const index = computed(() => buildKnowledgeIndex(props.data))
const allNodes = computed(() => [...index.value.nodes.values()])
const selectionKey = computed(() => props.selectedNode?.id ?? props.selectedEdge?.id ?? null)
watch(selectionKey, (selected, previous) => {
  if (selected) tab.value = 'detail'
  else if (previous && tab.value === 'detail') tab.value = 'tree'
  scrollToTop()
}, { immediate: true })
function scrollToTop() { void nextTick(() => { const content = panel.value?.querySelector<HTMLElement>('.el-tabs__content'); if (content) content.scrollTop = 0 }) }
watch(tab, scrollToTop)
function focusSearch() { search.value?.focusSearch() }
function showDetails() { tab.value = 'detail'; scrollToTop() }
function focusNode(id: string) { showDetails(); emit('focus', id) }
defineExpose({ focusSearch, showDetails })
</script>

<template>
  <div ref="panel" class="explorer flex h-full min-h-0 flex-col overflow-hidden bg-[var(--surface)]">
    <div class="shrink-0 px-[20px] pt-4">
      <div class="mb-3 flex h-8 items-center justify-between gap-2">
        <strong class="text-sm font-medium">探索</strong>
        <BaseButton v-if="mobile" id="panel-close" variant="plain" size="sm" aria-label="关闭探索面板" @click="emit('close')">关闭</BaseButton>
      </div>
      <KnowledgeSearch ref="search" :nodes="allNodes" :course-labels="index.courseLabels" @focus="focusNode" />
    </div>
    <ElTabs v-model="tab" class="explorer-tabs mt-3 flex min-h-0 flex-1 flex-col" aria-label="探索方式">
      <ElTabPane label="知识层级" name="tree">
        <div class="px-[20px] py-4"><KnowledgeTree :data="data" :index="index" :selected-id="state?.selectedId ?? null" @focus="focusNode" /></div>
      </ElTabPane>
      <ElTabPane label="专题" name="themes">
        <div class="px-[20px] py-4"><ThemeList :data="data" :index="index" @scope="(ids, context) => emit('scope', ids, context)" /></div>
      </ElTabPane>
      <ElTabPane label="关系详情" name="detail">
        <div class="px-[20px] py-4"><RelationDetails :data="data" :index="index" :state="state" :node="selectedNode" :edge="selectedEdge"
          @focus="focusNode" @scope="(ids, context) => emit('scope', ids, context)" @neighbors="emit('neighbors', $event)" @toggle="emit('toggle', $event)" @clear="emit('clear')" /></div>
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<style scoped>
.explorer{border-color:var(--line)}
.explorer-tabs :deep(.el-tabs__header){margin:0 20px;flex:none}
.explorer-tabs :deep(.el-tabs__nav-wrap::after){height:1px;background:var(--line)}
.explorer-tabs :deep(.el-tabs__item){font-size:var(--fs-sm);font-weight:400;height:40px;color:var(--muted);padding:0 12px}
.explorer-tabs :deep(.el-tabs__item.is-active){color:var(--text)}
.explorer-tabs :deep(.el-tabs__active-bar){background:var(--accent)}
.explorer-tabs :deep(.el-tabs__content){min-height:0;overflow:auto;flex:1;scrollbar-width:thin;scrollbar-color:var(--border) transparent}
</style>
