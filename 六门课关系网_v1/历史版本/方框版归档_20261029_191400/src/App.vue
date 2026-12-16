<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import GraphCanvas from './components/GraphCanvas.vue'
import GraphToolbar from './components/GraphToolbar.vue'
import ExplorerPanel from './components/ExplorerPanel.vue'
import AppIcon from './components/AppIcon.vue'
import { knowledgeData as data } from './data'
import { useKnowledgeGraph } from './composables/useKnowledgeGraph'
import { useTheme } from './composables/useTheme'
import { topicPlans } from './graph/topicLayout'
import type { CourseId, ScopeDescriptor } from './graph/types'

const media = window.matchMedia('(max-width: 760px)')
const mobile = ref(media.matches)
const panelOpen = ref(!media.matches)
const helpOpen = ref(false)
const exporting = ref(false)
const explorer = ref<InstanceType<typeof ExplorerPanel> | null>(null)
const { theme, toggleTheme } = useTheme()
const graph = useKnowledgeGraph(data, () => { panelOpen.value = true; explorer.value?.showDetails() })
const { state, ready, error, selectedNode, selectedEdge, title, subtitle } = graph
const topic = computed(() => state.value?.scope.kind === 'theme' ? topicPlans[state.value.scope.id || ''] : undefined)
const filter = computed(() => state.value?.filter ?? { crossOnly: false, type: '', labels: false, showHierarchy: true })
const children = new Map<string, string[]>()
for (const node of data.nodes) children.set(node.parent, [...(children.get(node.parent) || []), node.id])
function descendants(id: string): string[] { return [id, ...(children.get(id) || []).flatMap(descendants)] }
function closePanel() {
  if (document.querySelector('#explorer')?.contains(document.activeElement)) document.querySelector<HTMLButtonElement>('#panel-toggle')?.focus()
  panelOpen.value = false
}
async function focusSearch() { panelOpen.value = true; await nextTick(); explorer.value?.focusSearch() }
watch(panelOpen, async open => {
  if (open && mobile.value) { await nextTick(); document.querySelector<HTMLElement>('#explorer')?.focus() }
})
async function focusNode(id: string) { await graph.invoke(g => g.focus(id)); if (mobile.value) closePanel() }
async function setScope(ids: string[], scope: ScopeDescriptor) {
  if (scope.kind === 'theme' || mobile.value) { closePanel(); await nextTick() }
  await graph.invoke(async g => { await g.resize(); await g.setScope(ids, scope); if (scope.kind === 'theme' && mobile.value) await g.readable() })
  if (scope.kind === 'theme') document.querySelector<HTMLElement>('#graph')?.focus({ preventScroll: true })
}
function courseScope(id: string) {
  const course = data.courses.find(c => c.id === id)
  if (course) void setScope(descendants('course.' + id), { kind: 'course', id: 'course.' + id, label: course.label })
}
async function neighbors(id: string) { await graph.invoke(g => g.focus(id, { neighbors: true })); if (mobile.value) closePanel() }
async function exportImage() {
  const current = graph.instance.value
  if (!current || exporting.value) return
  exporting.value = true
  try {
    const url = await current.exportPNG()
    if (!url) return
    const anchor = document.createElement('a')
    anchor.href = url; anchor.download = '知络-知识关系图谱.png'; anchor.click()
    ElMessage.success('已导出当前关系图')
  } catch (cause) { ElMessage.error(cause instanceof Error ? cause.message : '导出未完成，请重试') }
  finally { exporting.value = false }
}
watch([theme, ready], ([value, isReady]) => { if (isReady) void graph.invoke(g => g.setTheme(value)) })
function shortcuts(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey || helpOpen.value) return
  if ((event.target as Element | null)?.closest('input,textarea,select,[contenteditable="true"]')) return
  if (event.key === '/') { event.preventDefault(); void focusSearch() }
  if (event.key === 'Escape' && mobile.value) closePanel()
}
function breakpoint(event: MediaQueryListEvent) { mobile.value = event.matches; panelOpen.value = !event.matches }
onMounted(() => { document.addEventListener('keydown', shortcuts); media.addEventListener('change', breakpoint) })
onBeforeUnmount(() => { document.removeEventListener('keydown', shortcuts); media.removeEventListener('change', breakpoint) })
const labelColor = (id: CourseId) => `var(--${id})`
</script>

<template>
  <a class="skip-link" href="#search" @click.prevent="focusSearch">跳到知识点搜索</a>
  <div class="app-grid">
    <GraphToolbar :depth="state?.depth ?? 4" :theme="theme" :panel-open="panelOpen" :ready="ready" :exporting="exporting" @depth="graph.invoke(g => g.setDepth($event))" @theme="toggleTheme" @panel="panelOpen ? closePanel() : panelOpen = true" @help="helpOpen = true" @export="exportImage"/>
    <div class="workspace min-h-0 overflow-hidden" :class="{ 'panel-hidden': !panelOpen }">
      <GraphCanvas :class="{ 'topic-map': !!topic }" :inert="panelOpen && mobile" :loading="!ready" :error="error" @ready="graph.mount($event, theme)" @dispose="graph.dispose" @zoom="graph.invoke(g => g.zoomBy($event))" @pan="graph.invoke(g => g.panBy($event))" @fit="graph.invoke(g => g.fit())">
        <div class="map-top pointer-events-none absolute flex justify-between gap-4">
          <div class="pointer-events-auto max-w-[430px]"><h1 id="scope-title" class="m-0 mb-1 text-xl font-medium">{{ title }}</h1><p class="m-0 text-xs text-[var(--muted)]">{{ subtitle }}</p><button v-if="state?.scope.kind !== 'all' && state" id="back-all" class="scope-back mt-3" @click="graph.invoke(g => g.showAll())">返回全部课程</button></div>
          <div class="filters pointer-events-auto flex flex-wrap items-start justify-end gap-1" aria-label="关系显示选项">
            <button id="cross-filter" class="filter-chip" :disabled="!ready" :aria-pressed="filter.crossOnly" @click="graph.invoke(g => g.setFilter({ crossOnly: !filter.crossOnly }))">只看跨课</button>
            <button id="hierarchy-filter" v-if="!topic" class="filter-chip" :disabled="!ready" :aria-pressed="filter.showHierarchy" @click="graph.invoke(g => g.setFilter({ showHierarchy: !filter.showHierarchy }))">层级连线</button>
            <button id="labels-filter" v-if="!topic" class="filter-chip" :disabled="!ready" :aria-pressed="filter.labels" @click="graph.invoke(g => g.setFilter({ labels: !filter.labels }))">文字标签</button>
            <ElSelect v-if="topic" class="topic-locator" placeholder="定位分区" aria-label="定位专题分区" title="只移动画布，保留全部知识点" size="small" @update:model-value="graph.invoke(g => g.readSection(Number($event)))"><ElOption v-for="(section, index) in topic.sections" :key="section.title" :label="section.title" :value="index"/></ElSelect><ElSelect id="relation-type" class="relation-type" :model-value="filter.type || 'all'" :disabled="!ready" size="small" aria-label="关系类型" @update:model-value="graph.invoke(g => g.setFilter({ type: $event === 'all' ? '' : $event }))"><ElOption label="全部关系" value="all"/><ElOption v-for="(label, value) in data.relation_types" :key="value" :label="label" :value="value"/></ElSelect>
          </div>
        </div>
        <div class="map-bottom pointer-events-none absolute flex items-end justify-between gap-5">
          <div class="legend-box pointer-events-auto min-w-0"><div class="legend flex flex-wrap gap-x-4 gap-y-1" aria-label="课程图例"><button v-for="course in data.courses" :key="course.id" class="legend-button" @click="courseScope(course.id)"><span class="course-dot" :style="{ background: labelColor(course.id) }"/>{{ course.label }}</button></div><div class="map-key mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--subtle)]"><span><i class="key-line"/>知识关系</span><template v-if="!topic"><span><i class="key-line dashed"/>层级归属</span><span>大圆：课程 · 菱形：模块 · 小圆：知识点</span></template><template v-else><span>箭头表示关系方向 · 节点下方标明课程</span><span>全部知识点均保留，拖动或定位分区查看</span></template></div><div id="graph-status" class="mt-3 text-[11px] text-[var(--subtle)]" aria-live="polite" :data-nodes="state?.visibleNodes" :data-relations="state?.representedRelations" :data-selected="state?.selectedId || ''" :data-topic="state?.scope.kind === 'theme' ? state.scope.id : ''" :data-mode="state?.mode" :data-loading="state?.loading">{{ state ? `当前 ${state.visibleNodes} 个图节点 · ${state.representedRelations} 条知识关系 · ${state.hierarchyEdges} 条层级线` : '正在准备图谱' }}</div></div>
          <div class="map-tools pointer-events-auto flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1" aria-label="画布工具"><button v-if="topic" id="readable" class="scope-back" @click="graph.invoke(g => g.readable())">{{ mobile ? '阅读' : '清晰阅读' }}</button><button id="zoom-out" class="icon-button" aria-label="缩小" @click="graph.invoke(g => g.zoomBy(.8))"><AppIcon name="minus"/></button><span id="zoom-value" class="min-w-10 text-center text-[11px] text-[var(--muted)]">{{ Math.round((state?.zoom || 1) * 100) }}%</span><button id="zoom-in" class="icon-button" aria-label="放大" @click="graph.invoke(g => g.zoomBy(1.25))"><AppIcon name="plus"/></button><span class="tools-divider"/><button id="fit" class="icon-button" aria-label="适应画布" title="适应画布（F）" @click="graph.invoke(g => g.fit())"><AppIcon name="fit"/></button></div>
        </div>
      </GraphCanvas>
      <button v-if="panelOpen && mobile" class="panel-scrim absolute inset-0 z-30 bg-black/40" aria-label="关闭探索面板" @click="closePanel"/>
      <aside id="explorer" tabindex="-1" v-show="panelOpen" class="explorer-shell min-h-0 overflow-hidden border-l border-[var(--line)] bg-[var(--surface)]" :inert="!panelOpen" aria-label="图谱探索"><ExplorerPanel ref="explorer" :data="data" :state="state" :selected-node="selectedNode" :selected-edge="selectedEdge" :mobile="mobile" @focus="focusNode" @course="courseScope" @scope="setScope" @neighbors="neighbors" @toggle="graph.invoke(g => g.toggle($event))" @clear="graph.invoke(g => g.clearSelection())" @close="closePanel"/></aside>
    </div>
  </div>
  <ElDialog v-model="helpOpen" title="如何读这张关系网" width="min(520px, calc(100vw - 32px))" align-center append-to-body>
    <div class="help-content"><p>颜色区分六门课程，大节点是课程，中等节点是模块，小节点是知识点。实线表示知识关系，虚线表示层级归属。</p><dl><dt>专题阅读</dt><dd>专题完整显示所有选定知识点，按阶段或机制分区。分区顺序只用于阅读；连线保留真实方向，点击可查看条件与依据。清晰阅读按钮可放大文字。</dd><dt>从粗到细</dt><dd>顶部切换课程、模块、知识点；双击有下级的节点，或在详情中展开、收起。</dd><dt>查看联系</dt><dd>点击节点突出邻居；点击连线查看关系、方向、条件和依据。汇总数字表示原始关系数量。</dd><dt>移动缩放</dt><dd>拖动画布移动、滚轮缩放，拖动节点调整位置。也可使用右下角按钮。</dd><dt>键盘操作</dt><dd>/ 搜索；画布内 + / − 缩放，方向键平移，F 适应。目录可用 Tab 与 Enter 操作。</dd></dl><p>这里展示知识之间的关系与层级，不提供知识点讲解。</p></div>
  </ElDialog>
</template>
