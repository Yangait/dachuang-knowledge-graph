import { computed, markRaw, onBeforeUnmount, shallowRef, ref } from 'vue'
import { topicPlans } from '../graph/topicLayout'
import { KnowledgeGraph } from '../graph/KnowledgeGraph'
import type { GraphState, KnowledgeData, ScopeDescriptor, Theme } from '../graph/types'

export function useKnowledgeGraph(data: KnowledgeData, onPick: () => void) {
  const instance = shallowRef<KnowledgeGraph | null>(null)
  const state = shallowRef<GraphState | null>(null)
  const error = ref('')
  const ready = ref(false)
  let observer: ResizeObserver | null = null
  let resizeFrame = 0
  let generation = 0
  let hydrating = true

  function syncHash(snapshot: GraphState) {
    if (hydrating) return
    const hash = snapshot.selectedId ? '#node=' + encodeURIComponent(snapshot.selectedId) : ''
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash)
  }
  async function invoke(action: (graph: KnowledgeGraph) => Promise<unknown>) {
    const graph = instance.value
    if (!graph || !ready.value) return
    const current = generation
    try { await action(graph) } catch (cause) {
      if (current === generation) error.value = cause instanceof Error ? cause.message : String(cause)
    }
  }
  function dispose() {
    generation++
    ready.value = false
    observer?.disconnect()
    observer = null
    cancelAnimationFrame(resizeFrame)
    window.removeEventListener('hashchange', readHash)
    instance.value?.destroy()
    instance.value = null
  }
  async function mount(container: HTMLElement, theme: Theme) {
    dispose()
    const current = generation
    hydrating = true
    error.value = ''
    state.value = null
    const initialId = new URLSearchParams(location.hash.slice(1)).get('node')
    try {
      const graph = markRaw(new KnowledgeGraph({
        container, data, theme,
        onChange: snapshot => {
          if (current !== generation) return
          state.value = snapshot
          syncHash(snapshot)
        },
        onNodeSelect: () => { if (current === generation) onPick() },
        onEdgeSelect: () => { if (current === generation) onPick() },
        onError: cause => { if (current === generation) error.value = cause.message },
      }))
      instance.value = graph
      await graph.ready
      if (current !== generation) return
      ready.value = true
      observer = new ResizeObserver(() => {
        cancelAnimationFrame(resizeFrame)
        resizeFrame = requestAnimationFrame(() => { void invoke(g => g.resize()) })
      })
      observer.observe(container)
      if (initialId && graph.getNode(initialId)) await graph.focus(initialId)
      if (current !== generation) return
      hydrating = false
      state.value = graph.getState()
      syncHash(state.value)
      window.addEventListener('hashchange', readHash)
    } catch (cause) {
      if (current === generation) error.value = cause instanceof Error ? cause.message : String(cause)
    }
  }
  function readHash() {
    const id = new URLSearchParams(location.hash.slice(1)).get('node')
    if (id && instance.value?.getNode(id)) void invoke(g => g.focus(id))
    else if (!id) void invoke(g => g.clearSelection())
  }
  const selectedNode = computed(() => state.value?.selectedId ? instance.value?.getNode(state.value.selectedId) ?? null : null)
  const selectedEdge = computed(() => state.value?.selectedEdge ?? null)
  const title = computed(() => {
    const s = state.value
    if (!s || s.scope.kind === 'all') return s?.depth === 2 ? '六门课之间的联系' : s?.depth === 3 ? '从课程深入到模块' : '六门课的知识全景'
    return s.scope.kind === 'theme' ? s.scope.label : `${s.scope.label || '所选知识'}的关系网络`
  })
  const subtitle = computed(() => {
    const s = state.value
    if (s?.scope.kind === 'theme') return topicPlans[s.scope.id || '']?.reading || data.themes.find(t => t.id === s.scope.id)?.note || '穿过不同课程，查看知识之间的连接'
    if (s?.scope.kind === 'neighbors') return '只展示直接相连的知识点及其层级'
    if (s && s.scope.kind !== 'all') return '所选层级下的知识关系与归属'
    if (s?.depth === 2) return '连线汇总课程间的原始知识关系'
    if (s?.depth === 3) return `${data.stats.modules} 个模块，连接不同课程的知识结构`
    return `${data.stats.knowledge_points} 个知识点，${data.stats.semantic_relations} 条知识关系`
  })
  async function setScope(ids: string[], scope: ScopeDescriptor) { await invoke(g => g.setScope(ids, scope)) }
  onBeforeUnmount(dispose)
  return { instance, state, error, ready, selectedNode, selectedEdge, title, subtitle, mount, dispose, invoke, setScope }
}
