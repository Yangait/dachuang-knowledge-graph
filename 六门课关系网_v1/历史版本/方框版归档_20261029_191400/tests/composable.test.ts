// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount as mountComponent, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { useKnowledgeGraph } from '../src/composables/useKnowledgeGraph'
import type { GraphState, KnowledgeData, KnowledgeGraphOptions, NodeInfo } from '../src/graph/types'

vi.mock('../src/graph/KnowledgeGraph', () => ({
  KnowledgeGraph: class {
    constructor(options: KnowledgeGraphOptions) {
      const graph = new FakeGraph(options)
      graphs.push(graph)
      return graph
    }
  },
}))

const data: KnowledgeData = {
  title: '知识关系', version: 'test', domains: [], courses: [], relation_types: {},
  nodes: [], relations: [], sources: [], themes: [],
  stats: { courses: 6, modules: 58, knowledge_points: 582, semantic_relations: 604,
    cross_course_relations: 107, hierarchy_links: 640, sources: 0, changes: 0,
    hierarchy_only_points: 0, course_pairs: [] },
}

function snapshot(selectedId: string | null = null): GraphState {
  return {
    visibleNodes: 2, visibleEdges: 1, semanticEdges: 1, semanticGroups: 1,
    hierarchyEdges: 0, internalGroups: 0, representedRelations: 1, zoom: 1,
    depth: 4, mode: 'all', scope: { kind: 'all' }, selectedId,
    selectedEdgeId: null, selectedEdge: null,
    filter: { crossOnly: false, type: 'all', showHierarchy: true, labels: true },
    nodeIds: ['cp.abi', 'co.tlb'], expandedIds: [], totalNodes: 2,
    totalRelations: 1, loading: false, theme: 'dark', revision: 1,
    renderer: 'test', internalRelationCount: 0,
  }
}

function deferred() {
  let resolve!: () => void
  let reject!: (reason: Error) => void
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

class FakeGraph {
  initialization = deferred()
  ready = this.initialization.promise
  state = snapshot()
  destroy = vi.fn()
  resize = vi.fn(async () => {})
  focus = vi.fn(async (id: string) => { this.publish(snapshot(id)) })
  clearSelection = vi.fn(async () => { this.publish(snapshot()) })
  constructor(public options: KnowledgeGraphOptions) {}
  getState() { return this.state }
  getNode(id: string): NodeInfo | undefined {
    if (!this.state.nodeIds.includes(id)) return undefined
    return {
      id, label: id === 'cp.abi' ? '应用二进制接口' : '快表',
      kind: 'concept', course: id === 'cp.abi' ? 'cp' : 'co', parent: '',
      aliases: [], source_refs: [], canExpand: false, expanded: false,
      childCount: 0, descendantCount: 0, internalRelationCount: 0, relationCount: 1,
    }
  }
  publish(value: GraphState) { this.state = value; this.options.onChange?.(value) }
}

const graphs: FakeGraph[] = []
const wrappers: VueWrapper[] = []
const observers: FakeResizeObserver[] = []
const frames = new Map<number, FrameRequestCallback>()
let frameId = 0

class FakeResizeObserver {
  observe = vi.fn()
  disconnect = vi.fn()
  constructor(private callback: ResizeObserverCallback) { observers.push(this) }
  notify() { this.callback([], this as unknown as ResizeObserver) }
}

function harness() {
  let api!: ReturnType<typeof useKnowledgeGraph>
  const onPick = vi.fn()
  const wrapper = mountComponent(defineComponent({
    setup() { api = useKnowledgeGraph(data, onPick); return () => h('div') },
  }))
  wrappers.push(wrapper)
  const container = wrapper.element as HTMLElement
  return { api, onPick, wrapper, container }
}

async function initialized() {
  const view = harness()
  const mounted = view.api.mount(view.container, 'dark')
  const graph = graphs.at(-1)!
  graph.initialization.resolve()
  await mounted
  return { ...view, graph }
}

beforeEach(() => {
  graphs.length = 0
  observers.length = 0
  frames.clear()
  frameId = 0
  history.replaceState(null, '', '/graph?view=network')
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => {
    frames.set(++frameId, callback)
    return frameId
  }))
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id: number) => { frames.delete(id) }))
})

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useKnowledgeGraph lifecycle and URL navigation', () => {
  it('keeps an incoming deep link until initialization finishes, then selects its node', async () => {
    history.replaceState(null, '', '/graph?view=network#node=co.tlb')
    const { api, container } = harness()
    const mounted = api.mount(container, 'dark')
    const graph = graphs[0]!

    graph.publish(snapshot())
    expect(location.hash).toBe('#node=co.tlb')
    expect(graph.focus).not.toHaveBeenCalled()
    expect(api.ready.value).toBe(false)

    graph.initialization.resolve()
    await mounted

    expect(graph.focus).toHaveBeenCalledExactlyOnceWith('co.tlb')
    expect(api.selectedNode.value?.id).toBe('co.tlb')
    expect(api.ready.value).toBe(true)
    expect(location.hash).toBe('#node=co.tlb')
  })

  it('keeps selection and the shareable URL in sync without replacing the path or query', async () => {
    const { api, graph } = await initialized()
    graph.publish(snapshot('cp.abi'))

    expect(api.selectedNode.value?.label).toBe('应用二进制接口')
    expect(location.pathname + location.search + location.hash).toBe('/graph?view=network#node=cp.abi')

    graph.publish(snapshot())
    expect(api.selectedNode.value).toBeNull()
    expect(location.pathname + location.search + location.hash).toBe('/graph?view=network')
  })

  it('responds to browser hash navigation and removes that listener on unmount', async () => {
    const { graph, wrapper } = await initialized()
    history.replaceState(null, '', '/graph#node=cp.abi')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(graph.focus).toHaveBeenCalledExactlyOnceWith('cp.abi')

    history.replaceState(null, '', '/graph')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(graph.clearSelection).toHaveBeenCalledOnce()

    wrapper.unmount()
    history.replaceState(null, '', '/graph#node=co.tlb')
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(graph.focus).toHaveBeenCalledTimes(1)
    expect(graph.destroy).toHaveBeenCalledOnce()
  })

  it('destroys a graph unmounted during initialization and ignores its late callbacks', async () => {
    const { api, container, onPick, wrapper } = harness()
    const mounted = api.mount(container, 'dark')
    const graph = graphs[0]!
    wrapper.unmount()

    graph.publish(snapshot('cp.abi'))
    graph.options.onNodeSelect?.(graph.getNode('cp.abi')!)
    graph.options.onEdgeSelect?.({ id: 'r1', source: 'cp.abi', target: 'co.tlb',
      kind: 'semantic', aggregated: false, directed: true, relations: [] })
    graph.options.onError?.(new Error('late render error'))
    graph.initialization.resolve()
    await mounted

    expect(graph.destroy).toHaveBeenCalledOnce()
    expect(api.instance.value).toBeNull()
    expect(api.state.value).toBeNull()
    expect(api.ready.value).toBe(false)
    expect(api.error.value).toBe('')
    expect(onPick).not.toHaveBeenCalled()
    expect(observers).toHaveLength(0)
    expect(location.hash).toBe('')
  })

  it('lets a new mount own state and selection even if the previous initialization completes later', async () => {
    const { api, container, onPick } = harness()
    const previousMount = api.mount(container, 'dark')
    const previous = graphs[0]!
    const currentMount = api.mount(container, 'light')
    const current = graphs[1]!
    current.initialization.resolve()
    await currentMount
    current.publish(snapshot('co.tlb'))
    current.options.onNodeSelect?.(current.getNode('co.tlb')!)

    previous.publish(snapshot('cp.abi'))
    previous.options.onNodeSelect?.(previous.getNode('cp.abi')!)
    previous.options.onError?.(new Error('obsolete graph failed'))
    previous.initialization.resolve()
    await previousMount

    expect(previous.destroy).toHaveBeenCalledOnce()
    expect(api.selectedNode.value?.id).toBe('co.tlb')
    expect(location.hash).toBe('#node=co.tlb')
    expect(api.error.value).toBe('')
    expect(api.ready.value).toBe(true)
    expect(onPick).toHaveBeenCalledOnce()
    expect(observers).toHaveLength(1)
  })

  it('coalesces container resizes and cancels queued resize work when unmounted', async () => {
    const { graph, container, wrapper } = await initialized()
    const observer = observers[0]!
    expect(observer.observe).toHaveBeenCalledExactlyOnceWith(container)
    observer.notify()
    observer.notify()
    expect(frames.size).toBe(1)
    const callback = [...frames.values()][0]!
    frames.clear()
    callback(0)
    expect(graph.resize).toHaveBeenCalledOnce()

    observer.notify()
    expect(frames.size).toBe(1)
    wrapper.unmount()
    expect(observer.disconnect).toHaveBeenCalledOnce()
    expect(frames.size).toBe(0)
  })

  it('does not surface a rejected command from a graph that has been disposed', async () => {
    const { api } = await initialized()
    const command = deferred()
    const completion = api.invoke(() => command.promise)
    api.dispose()
    command.reject(new Error('stale layout failed'))
    await completion
    expect(api.error.value).toBe('')
  })
})
