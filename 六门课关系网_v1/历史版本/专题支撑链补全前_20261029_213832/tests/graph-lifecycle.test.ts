import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KnowledgeData, GraphState } from '../src/graph/types'

const mock = vi.hoisted(() => {
  let renderGate: Promise<void> | undefined
  class MockGraph {
    listeners = new Map<string, (event: object) => void>()
    constructor() { instances.push(this) }
    on = vi.fn((name: string, listener: (event: object) => void) => { this.listeners.set(name, listener) })
    setOptions = vi.fn()
    setData = vi.fn()
    render = vi.fn(() => renderGate ?? Promise.resolve())
    draw = vi.fn(() => Promise.resolve())
    fitView = vi.fn(() => Promise.resolve())
    zoomTo = vi.fn(() => Promise.resolve())
    zoomBy = vi.fn(() => Promise.resolve())
    translateBy = vi.fn(() => Promise.resolve())
    focusElement = vi.fn(() => Promise.resolve())
    resize = vi.fn()
    updateNodeData = vi.fn()
    updateEdgeData = vi.fn()
    getZoom = vi.fn(() => 1)
    destroy = vi.fn(() => { this.listeners.clear() })
  }
  const instances: MockGraph[] = []
  return { MockGraph, instances, setRenderGate: (gate?: Promise<void>) => { renderGate = gate } }
})

vi.mock('@antv/g6', () => ({ Graph: mock.MockGraph }))
import { KnowledgeGraph } from '../src/graph/KnowledgeGraph'

const data: KnowledgeData = {
  title: 'lifecycle fixture', version: '1', domains: [], relation_types: { uses: '使用' }, themes: [], sources: [],
  courses: [
    { id: 'c', label: 'C语言', domain: 'software', color: '#73acff' },
    { id: 'dm', label: '离散数学', domain: 'math', color: '#b99aff' },
  ],
  nodes: [
    { id: 'c.one', label: '表达式', kind: 'concept', course: 'c', parent: 'course.c', aliases: [], source_refs: [] },
    { id: 'c.two', label: '函数', kind: 'concept', course: 'c', parent: 'course.c', aliases: [], source_refs: [] },
    { id: 'dm.logic', label: '命题逻辑', kind: 'concept', course: 'dm', parent: 'course.dm', aliases: [], source_refs: [] },
  ],
  relations: [{ id: 'r1', source: 'c.one', target: 'dm.logic', type: 'uses', label: '使用', condition: '布尔表达式', directed: true, cross_course: true, source_refs: [] }],
  stats: { courses: 2, modules: 0, knowledge_points: 3, semantic_relations: 1, cross_course_relations: 1, hierarchy_links: 3, sources: 0, changes: 0, hierarchy_only_points: 1, course_pairs: [] },
}
const makeContainer = () => ({ style: {}, clientWidth: 1000, clientHeight: 700, setAttribute: vi.fn(), removeAttribute: vi.fn() }) as unknown as HTMLElement
const engines: KnowledgeGraph[] = []
const create = (onChange = vi.fn<(state: GraphState) => void>(), onError = vi.fn<(error: Error) => void>()) => {
  const engine = new KnowledgeGraph({ container: makeContainer(), data, onChange, onError })
  engines.push(engine); return engine
}

beforeEach(() => {
  mock.instances.length = 0; mock.setRenderGate()
  vi.stubGlobal('window', { innerWidth: 1200 })
})
afterEach(() => { engines.splice(0).forEach(engine => engine.destroy()); vi.unstubAllGlobals() })

describe('graph scope and lifecycle', () => {
  it('synchronizes scope metadata, cross-scope focus, selection, and reset', async () => {
    const engine = create(); await engine.ready
    await engine.setScope(['c.one'], { kind: 'theme', id: 'expressions', label: '表达式专题' })
    expect(engine.getState().scope).toEqual({ kind: 'theme', id: 'expressions', label: '表达式专题' })
    await engine.focus('dm.logic')
    expect(engine.getState()).toMatchObject({ scope: { kind: 'all' }, mode: 'all', selectedId: 'dm.logic' })
    expect(engine.getState().nodeIds).toContain('c.two')
    await engine.clearSelection()
    expect(engine.getState()).toMatchObject({ selectedId: null, selectedEdgeId: null, selectedEdge: null })
    await engine.focus('c.one', { neighbors: true })
    expect(engine.getState().scope).toEqual({ kind: 'neighbors', id: 'c.one', label: '表达式' })
    expect(engine.getState().nodeIds).not.toContain('c.two')
    await engine.reset()
    expect(engine.getState()).toMatchObject({ scope: { kind: 'all' }, selectedId: null, visibleNodes: 5 })
  })

  it('exposes original selected edge relations and clears the snapshot with selection', async () => {
    const engine = create(); await engine.ready
    const graph = mock.instances[0]!
    graph.listeners.get('edge:click')!({ target: { id: 'semantic:c.one|dm.logic' } })
    await engine.fit() // Wait for the serialized event work.
    expect(engine.getState().selectedEdge?.relations[0]).toEqual(data.relations[0])
    await engine.clearSelection()
    expect(engine.getState().selectedEdge).toBeNull()
  })

  it('stops all work and notifications when destroyed during pending G6 render', async () => {
    let finishRender!: () => void
    mock.setRenderGate(new Promise<void>(resolve => { finishRender = resolve }))
    const onChange = vi.fn<(state: GraphState) => void>(), onError = vi.fn<(error: Error) => void>()
    const engine = create(onChange, onError)
    const outcome = engine.ready.catch(error => error as Error)
    await vi.waitFor(() => expect(mock.instances[0]!.render).toHaveBeenCalledTimes(1))
    const callsBeforeDestroy = onChange.mock.calls.length
    engine.destroy(); engine.destroy(); finishRender()
    expect(await outcome).toMatchObject({ name: 'AbortError' })
    expect(mock.instances[0]!.fitView).not.toHaveBeenCalled()
    expect(mock.instances[0]!.draw).not.toHaveBeenCalled()
    expect(mock.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(callsBeforeDestroy)
    expect(onError).not.toHaveBeenCalled()
  })

  it('cancels queued commands and allows clean repeated mounts', async () => {
    const first = create(); await first.ready
    const queued = first.setDepth(2).catch(error => error as Error)
    first.destroy()
    expect(await queued).toMatchObject({ name: 'AbortError' })
    const second = create(); await second.ready
    await second.resize()
    expect(mock.instances).toHaveLength(2)
    expect(mock.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(mock.instances[1]!.resize).toHaveBeenCalledWith(1000, 700)
    expect(second.getState().visibleNodes).toBe(5)
  })
})
