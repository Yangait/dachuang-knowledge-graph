import { describe, expect, it } from 'vitest'
import rawData from '../data/knowledge-graph.json'
import type { KnowledgeData } from '../src/graph/types'
import { layoutTopic, projectTopic, topicPlans, TOPIC_CARD } from '../src/graph/topicLayout'

const data = rawData as KnowledgeData
describe('complete, ordered topic diagrams', () => {
  it.each(data.themes.map(t => [t.id, t] as const))('%s covers every authored node exactly once and preserves every relation', (id, theme) => {
    const before = JSON.stringify(data)
    const plan = topicPlans[id]!
    const scope = new Set(theme.node_ids)
    expect(plan.sections.flatMap(s => s.nodes).sort()).toEqual([...theme.node_ids].sort())
    const view = projectTopic(data, scope, { crossOnly: false, type: '' })
    expect(new Set(view.nodes.map(n => n.id))).toEqual(scope)
    expect(view.nodes.every(n => n.kind !== 'course' && n.kind !== 'module')).toBe(true)
    expect(view.edges.map(e => e.relations[0]!.id).sort()).toEqual(data.relations.filter(r => scope.has(r.source) && scope.has(r.target)).map(r => r.id).sort())
    for (const edge of view.edges) {
      const original = edge.relations[0]!
      expect(edge).toMatchObject({ source: original.source, target: original.target, directed: original.directed, aggregated: false })
      expect(data.relations).toContain(original)
    }
    const layout = layoutTopic(plan, view.nodes, view.represented)
    expect(layout.positions.size).toBe(theme.node_ids.length)
    expect(layout.routes.size).toBe(view.edges.length)
    expect(layoutTopic(plan, view.nodes, view.represented)).toEqual(layout)
    for (const point of layout.positions.values()) {
      expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true)
    }
    // Routing must leave the knowledge cards readable, including cross-column links.
    for (const edge of view.edges) {
      const route = layout.routes.get(edge.id)!
      const a = layout.positions.get(edge.source)!, b = layout.positions.get(edge.target)!
      const points = [[a.x + (route.sourcePort === 'right' ? 1 : -1) * TOPIC_CARD.width / 2, a.y], ...route.points,
        [b.x + (route.targetPort === 'right' ? 1 : -1) * TOPIC_CARD.width / 2, b.y]]
      for (let i = 1; i < points.length; i++) {
        const from = points[i - 1]!, to = points[i]!
        expect(from[0] === to[0] || from[1] === to[1]).toBe(true)
        for (const [nodeId, card] of layout.positions) {
          if (nodeId === edge.source || nodeId === edge.target) continue
          const inside = from[1] === to[1]
            ? Math.abs(from[1]! - card.y) < TOPIC_CARD.height / 2 && Math.max(from[0]!, to[0]!) > card.x - TOPIC_CARD.width / 2 && Math.min(from[0]!, to[0]!) < card.x + TOPIC_CARD.width / 2
            : Math.abs(from[0]! - card.x) < TOPIC_CARD.width / 2 && Math.max(from[1]!, to[1]!) > card.y - TOPIC_CARD.height / 2 && Math.min(from[1]!, to[1]!) < card.y + TOPIC_CARD.height / 2
          expect(inside, `${id}: ${edge.id} crosses ${nodeId}`).toBe(false)
        }
      }
    }
    expect(JSON.stringify(data)).toBe(before)
  })

  it('retains all topic nodes when relationship filters change', () => {
    const theme = data.themes.find(t => t.id === 'compile_execute')!
    const scope = new Set(theme.node_ids)
    const all = projectTopic(data, scope, { crossOnly: false, type: '' })
    const filtered = projectTopic(data, scope, { crossOnly: true, type: 'constraint' })
    expect(filtered.nodes.map(n => n.id)).toEqual(all.nodes.map(n => n.id))
    expect(filtered.represented.length).toBeGreaterThan(0)
    expect(filtered.represented.every(r => r.cross_course && r.type === 'constraint')).toBe(true)
  })
})
