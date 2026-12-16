import { describe, expect, it } from 'vitest'
import rawData from '../data/knowledge-graph.json'
import { ancestors, createIndex, defaultFilter, expandedForDepth, projectGraph } from '../src/graph/model'
import type { KnowledgeData } from '../src/graph/types'

const data = rawData as KnowledgeData
const index = createIndex(data)
const full = expandedForDepth(index, 4)

describe('canonical graph projection', () => {
  it('retains the exact 26-course inventory and full hierarchy', () => {
    const before = JSON.stringify(data)
    const view = projectGraph(data, index, full, null, defaultFilter())
    expect(data.nodes.filter(node => node.kind === 'module')).toHaveLength(266)
    expect(data.nodes.filter(node => node.kind !== 'module')).toHaveLength(2731)
    expect(view.nodes).toHaveLength(3023)
    expect(view.edges.filter(edge => edge.kind === 'hierarchy')).toHaveLength(2997)
    expect(view.represented).toHaveLength(3210)
    expect(view.semanticGroupCount).toBe(3190)
    expect(view.represented.filter(relation => relation.cross_course)).toHaveLength(524)
    expect(JSON.stringify(data)).toBe(before)
  })

  it('aggregates courses without losing original direction, conditions, or internal relations', () => {
    const view = projectGraph(data, index, expandedForDepth(index, 2), null, defaultFilter())
    expect(view.nodes).toHaveLength(26)
    expect(view.edges).toHaveLength(121)
    expect(view.edges.every(edge => edge.aggregated && !edge.directed)).toBe(true)
    const external = view.edges.flatMap(edge => edge.relations)
    const internal = [...view.internal.values()].flat()
    expect(external).toHaveLength(524)
    expect(internal).toHaveLength(2686)
    expect([...external, ...internal].map(relation => relation.id).sort()).toEqual(data.relations.map(relation => relation.id).sort())
    for (const relation of external) {
      expect(relation).toBe(data.relations.find(original => original.id === relation.id))
      expect(relation.condition).toBeTypeOf('string')
    }
  })

  it('keeps all relations represented through the 292-node module view', () => {
    const view = projectGraph(data, index, expandedForDepth(index, 3), null, defaultFilter())
    expect(view.nodes).toHaveLength(292)
    expect(view.nodes.every(node => node.kind === 'course' || node.kind === 'module')).toBe(true)
    expect(view.represented).toHaveLength(3210)
    expect(view.edges.filter(edge => edge.kind === 'hierarchy')).toHaveLength(266)
  })

  it.each([
    ['compile_execute', 92], ['logic_hardware', 37], ['memory', 50],
    ['calls', 32], ['concurrency', 42], ['formal_compiler', 50],
  ] as const)('projects the authored members of %s on their own', (themeId, expected) => {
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
    expect(cross.represented).toHaveLength(524)
    expect(cross.edges.every(edge => edge.kind === 'semantic')).toBe(true)
    expect(cross.nodes).toHaveLength(3023)
    const transformed = projectGraph(data, index, full, null, { ...defaultFilter(), type: 'transformation' })
    expect(transformed.represented).toHaveLength(95)
    expect(transformed.edges.filter(edge => edge.kind === 'hierarchy')).toHaveLength(2997)
  })

  it('collapses and restores detail nodes without manufacturing arrows', () => {
    const expanded = new Set(full)
    expanded.delete('de.half_adder')
    const view = projectGraph(data, index, expanded, null, defaultFilter())
    expect(view.nodes.some(node => node.id === 'de.sum_bit')).toBe(false)
    expect(view.nodes.some(node => node.id === 'de.carry_bit')).toBe(false)
    expect(view.represented).toHaveLength(3210)
    const restored = projectGraph(data, index, full, null, defaultFilter())
    expect(restored.edges.find(edge => edge.id === 'hierarchy:de.sum_bit')?.source).toBe('de.half_adder')
    for (const edge of restored.edges.filter(edge => edge.kind === 'semantic' && !edge.aggregated)) {
      expect(edge.directed).toBe(edge.relations[0]!.directed)
    }
  })
})
