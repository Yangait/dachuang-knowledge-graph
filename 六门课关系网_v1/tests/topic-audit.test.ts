import { expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import raw from '../data/knowledge-graph.json'
import { topicPlans } from '../src/graph/topicLayout'
import type { KnowledgeData } from '../src/graph/types'
const data = raw as KnowledgeData
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
it('preserves original records outside the review and validates all relations', () => {
  // Keep the pre-review digests for every original record outside the audited exceptions.
  const reviewedNodeIds = new Set<string>(["ddb.wound_die", "net.handshake"])
  const reviewedRelationIds = new Set<string>(["r0088", "r0089", "r0234", "r0338", "r0360", "r0465", "r0496", "r0558", "r0596"])
  expect(hash(data.nodes.filter(n => !reviewedNodeIds.has(n.id)))).toBe('bf006d7ef74407101a0fe9cd5ee4abb8a6e0f05bd3d38bf2cdf78dd03f45ba01')
  expect(hash(data.relations.filter(r => r.id <= 'r0604' && !reviewedRelationIds.has(r.id)))).toBe('a13809793e1b0ccaf4ef0208d33733d31529daca5a768c2310801d38359808e8')
  expect(data.nodes.map(n => n.id)).toHaveLength(2997)
  expect(hash(data.nodes.map(n => n.id))).toBe('21c4385093274c6ea0d4874386a9bd484260411969fee32aab89ebac4c9e7c87')
  expect(new Set(data.relations.map(r => r.id)).size).toBe(data.relations.length)
  const nodes = new Map(data.nodes.map(n => [n.id, n]))
  const sources = new Set(data.sources.map(s => s.id))
  for (const r of data.relations) {
    expect(nodes.has(r.source) && nodes.has(r.target)).toBe(true)
    expect(r.cross_course).toBe(nodes.get(r.source)!.course !== nodes.get(r.target)!.course)
    expect(r.condition.length).toBeGreaterThan(0)
    expect(r.source_refs.length).toBeGreaterThan(0)
    expect(r.source_refs.every(id => sources.has(id))).toBe(true)
  }
  expect(data.stats.semantic_relations).toBe(data.relations.length)
  expect(data.stats.cross_course_relations).toBe(data.relations.filter(r => r.cross_course).length)
})
it.each(data.themes)('$title has no isolated points and every support point connects to its anchor', theme => {
  const main = topicPlans[theme.id]!.sections.flatMap(s => s.nodes)
  const support = theme.support_branches!.flatMap(b => b.node_ids)
  // A node may be both a mainline row and part of a support branch; the union must cover every member.
  expect([...new Set([...main,...support])].sort()).toEqual([...new Set(theme.node_ids)].sort())
  const selected = new Set(theme.node_ids)
  const adjacency = new Map(theme.node_ids.map(id => [id,new Set<string>()]))
  for (const r of data.relations) if(selected.has(r.source) && selected.has(r.target)) {
    adjacency.get(r.source)!.add(r.target); adjacency.get(r.target)!.add(r.source)
  }
  for (const neighbors of adjacency.values()) expect(neighbors.size).toBeGreaterThan(0)
  for (const branch of theme.support_branches!) {
    const seen = new Set([branch.anchor]), queue = [branch.anchor]
    while (queue.length) for (const next of adjacency.get(queue.pop()!)!) if(!seen.has(next)) { seen.add(next); queue.push(next) }
    expect(branch.node_ids.filter(id => !seen.has(id))).toEqual([])
  }
})
it('includes mathematical and circuit foundations in the compile-execute topic', () => {
  const ids = new Set(data.themes.find(t => t.id === 'compile_execute')!.node_ids)
  expect(new Set(data.nodes.filter(n => ids.has(n.id)).map(n => n.course)).size).toBe(7)
  for (const id of ['dm.boolean_algebra','de.full_adder','de.dff','co.alu','dm.power_set','cp.dfa','dm.graph_coloring']) expect(ids.has(id)).toBe(true)
})

it('distinguishes a semantic dependency, a representation, and two scheduling events', () => {
  const relation = (id: string) => data.relations.find(r => r.id === id)
  expect(relation('r3073')).toMatchObject({source: 'ai.gradient_descent', target: 'calc.gradient', type: 'uses', directed: true})
  expect(relation('r0753')).toMatchObject({source: 'os.multilevel', target: 'ds.tree_base', type: 'representation'})
  expect(relation('r3090')).toMatchObject({source: 'de.schmitt', target: 'analog.comparator'})
  expect(relation('r2837')).toMatchObject({type: 'contrast', directed: false})
  expect(relation('r3094')).toMatchObject({source: 'ds.bfs', target: 'ds.queue', type: 'uses'})
  expect(relation('r0422')).toMatchObject({source: 'os.ready', target: 'os.running', directed: true})
  expect(relation('r3091')).toMatchObject({source: 'os.running', target: 'os.ready', directed: true})
})
