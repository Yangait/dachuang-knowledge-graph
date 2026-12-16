import { expect, it } from 'vitest'
import rawData from '../data/knowledge-graph.json'
import { createIndex, defaultFilter, expandedForDepth, projectGraph } from '../src/graph/model'
import { layoutTopicPoints, topicPlans } from '../src/graph/topicLayout'
import type { KnowledgeData } from '../src/graph/types'
const data = rawData as KnowledgeData
const index = createIndex(data)
it.each(data.themes)('$title keeps original nodes and relations with deterministic separated positions', theme => {
  const view = projectGraph(data, index, expandedForDepth(index, 4), new Set(theme.node_ids), defaultFilter())
  const before = JSON.stringify(view)
  const positions = layoutTopicPoints(topicPlans[theme.id]!, view.nodes, data.nodes, theme.support_branches)
  expect(positions.size).toBe(view.nodes.length)
  expect(positions).toEqual(layoutTopicPoints(topicPlans[theme.id]!, view.nodes, data.nodes, theme.support_branches))
  expect(JSON.stringify(view)).toBe(before)
  const points = [...positions.values()]
  for (let i=0;i<points.length;i++) for(let j=i+1;j<points.length;j++) {
    expect(Math.hypot(points[i]!.x-points[j]!.x, points[i]!.y-points[j]!.y)).toBeGreaterThan(35)
  }
})


it('places compilation points by process stage, independent of module membership', () => {
  const theme = data.themes.find(t => t.id === 'compile_execute')!
  const view = projectGraph(data, index, expandedForDepth(index, 4), new Set(theme.node_ids), defaultFilter())
  const plan = topicPlans.compile_execute!
  const points = layoutTopicPoints(plan, view.nodes, data.nodes, theme.support_branches)
  plan.sections.forEach((section, column) => {
    const positions = section.nodes.map(id => points.get(id)!)
    for (let i = 1; i < positions.length; i++) expect(positions[i]!.y).toBeGreaterThan(positions[i - 1]!.y)
    if (column > 0) {
      const previousRight = Math.max(...plan.sections[column - 1]!.nodes.map(id => points.get(id)!.x))
      expect(Math.min(...positions.map(p => p.x))).toBeGreaterThan(previousRight)
    }
  })
})
