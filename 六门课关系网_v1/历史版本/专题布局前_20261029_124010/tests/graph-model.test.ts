import { describe, expect, it } from 'vitest'
import rawData from '../data/knowledge-graph.json'
import { ancestors, createIndex, defaultFilter, expandedForDepth, projectGraph } from '../src/graph/model'
import type { KnowledgeData } from '../src/graph/types'

const data = rawData as KnowledgeData
const index = createIndex(data)
const full = expandedForDepth(index, 4)

describe('canonical graph projection', () => {
  it('retains the exact six-course inventory and full hierarchy', () => {
    const before = JSON.stringify(data)
    const view = projectGraph(data, index, full, null, defaultFilter())
    expect(data.nodes.filter(node => node.kind === 'module')).toHaveLength(58)
    expect(data.nodes.filter(node => node.kind !== 'module')).toHaveLength(582)
    expect(view.nodes).toHaveLength(646)
    expect(view.edges.filter(edge => edge.kind === 'hierarchy')).toHaveLength(640)
    expect(view.represented).toHaveLength(604)
    expect(view.semanticGroupCount).toBe(603)
    expect(view.represented.filter(relation => relation.cross_course)).toHaveLength(107)
    expect(JSON.stringify(data)).toBe(before)
  })

  it('aggregates courses without losing original direction, conditions, or internal relations', () => {
    const view = projectGraph(data, index, expandedForDepth(index, 2), null, defaultFilter())
    expect(view.nodes).toHaveLength(6)
    expect(view.edges).toHaveLength(13)
    expect(view.edges.every(edge => edge.aggregated && !edge.directed)).toBe(true)
    const external = view.edges.flatMap(edge => edge.relations)
    const internal = [...view.internal.values()].flat()
    expect(external).toHaveLength(107)
    expect(internal).toHaveLength(497)
    expect([...external, ...internal].map(relation => relation.id).sort()).toEqual(data.relations.map(relation => relation.id).sort())
    for (const relation of external) {
      expect(relation).toBe(data.relations.find(original => original.id === relation.id))
      expect(relation.condition).toBeTypeOf('string')
    }
  })

  it('keeps all relations represented through the 64-node module view', () => {
    const view = projectGraph(data, index, expandedForDepth(index, 3), null, defaultFilter())
    expect(view.nodes).toHaveLength(64)
    expect(view.nodes.every(node => node.kind === 'course' || node.kind === 'module')).toBe(true)
    expect(view.represented).toHaveLength(604)
    expect(view.edges.filter(edge => edge.kind === 'hierarchy')).toHaveLength(58)
  })

  it.each([
    ['compile_execute', 33], ['logic_hardware', 25], ['memory', 30],
    ['calls', 22], ['concurrency', 16], ['formal_compiler', 24],
  ] as const)('limits %s to its authored endpoints while retaining ancestors', (themeId, expected) => {
    const theme = data.themes.find(item => item.id === themeId)!
    const scope = new Set(theme.node_ids)
    const view = projectGraph(data, index, full, scope, defaultFilter())
    expect(view.represented).toHaveLength(expected)
    expect(view.represented.every(relation => scope.has(relation.source) && scope.has(relation.target))).toBe(true)
    const allowed = new Set([...scope].flatMap(id => [id, ...ancestors(index, id)]))
    expect(new Set(view.nodes.map(node => node.id))).toEqual(allowed)
    const actualRelationIds = new Set(view.represented.map(relation => relation.id))
    for (const relation of data.relations) {
      expect(actualRelationIds.has(relation.id)).toBe(scope.has(relation.source) && scope.has(relation.target))
    }
  })

  it('applies relationship and hierarchy filters independently', () => {
    const cross = projectGraph(data, index, full, null, { ...defaultFilter(), crossOnly: true, showHierarchy: false })
    expect(cross.represented).toHaveLength(107)
    expect(cross.edges.every(edge => edge.kind === 'semantic')).toBe(true)
    expect(cross.nodes).toHaveLength(646)
    const transformed = projectGraph(data, index, full, null, { ...defaultFilter(), type: 'transformation' })
    expect(transformed.represented).toHaveLength(53)
    expect(transformed.edges.filter(edge => edge.kind === 'hierarchy')).toHaveLength(640)
  })

  it('collapses and restores detail nodes without manufacturing arrows', () => {
    const expanded = new Set(full)
    expanded.delete('de.half_adder')
    const view = projectGraph(data, index, expanded, null, defaultFilter())
    expect(view.nodes.some(node => node.id === 'de.sum_bit')).toBe(false)
    expect(view.nodes.some(node => node.id === 'de.carry_bit')).toBe(false)
    expect(view.represented).toHaveLength(604)
    const restored = projectGraph(data, index, full, null, defaultFilter())
    expect(restored.edges.find(edge => edge.id === 'hierarchy:de.sum_bit')?.source).toBe('de.half_adder')
    for (const edge of restored.edges.filter(edge => edge.kind === 'semantic' && !edge.aggregated)) {
      expect(edge.directed).toBe(edge.relations[0]!.directed)
    }
  })
})
