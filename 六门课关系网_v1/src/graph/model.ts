import type { GraphFilter, KnowledgeData, KnowledgeNode, Relation, ViewEdge } from './types'

/** Canonical immutable data is indexed once. Runtime course hubs are synthetic. */
export function createIndex(data: KnowledgeData) {
  const nodes = new Map<string, KnowledgeNode>()
  const children = new Map<string, string[]>()
  const degree = new Map<string, number>()
  for (const course of data.courses) nodes.set(`course.${course.id}`, {
    id: `course.${course.id}`, label: course.label, kind: 'course', course: course.id,
    parent: `domain.${course.domain}`, aliases: [], source_refs: [],
  })
  for (const node of data.nodes) nodes.set(node.id, { ...node })
  for (const node of nodes.values()) {
    const siblings = children.get(node.parent) ?? []
    siblings.push(node.id); children.set(node.parent, siblings); degree.set(node.id, 0)
  }
  for (const relation of data.relations) {
    degree.set(relation.source, (degree.get(relation.source) ?? 0) + 1)
    degree.set(relation.target, (degree.get(relation.target) ?? 0) + 1)
  }
  return { nodes, children, degree }
}
export type KnowledgeIndex = ReturnType<typeof createIndex>

export function ancestors(index: KnowledgeIndex, id: string): string[] {
  const result: string[] = []
  let node = index.nodes.get(id)
  while (node && index.nodes.has(node.parent)) {
    result.push(node.parent); node = index.nodes.get(node.parent)
  }
  return result
}
export function descendants(index: KnowledgeIndex, id: string): string[] {
  const result: string[] = []
  const walk = (parent: string) => {
    for (const child of index.children.get(parent) ?? []) { result.push(child); walk(child) }
  }
  walk(id); return result
}
export function expandedForDepth(index: KnowledgeIndex, depth: 2 | 3 | 4): Set<string> {
  return new Set([...index.nodes.values()].filter(node => depth === 4 || (depth === 3 && node.kind === 'course')).map(node => node.id))
}
export const defaultFilter = (): GraphFilter => ({ crossOnly: false, type: '', showHierarchy: true, labels: false })

/** Project relations to visible ancestors without manufacturing directions or scope members. */
export function projectGraph(data: KnowledgeData, index: KnowledgeIndex, expanded: Set<string>, scope: Set<string> | null, filter: GraphFilter) {
  const allowed = scope ? new Set(scope) : null
  if (allowed && scope) for (const id of scope) for (const parent of ancestors(index, id)) allowed.add(parent)
  const visible = new Set<string>()
  const walk = (id: string) => {
    if (allowed && !allowed.has(id)) return
    visible.add(id)
    if (expanded.has(id)) for (const child of index.children.get(id) ?? []) walk(child)
  }
  for (const course of data.courses) walk(`course.${course.id}`)
  const representative = (id: string) => {
    let node = index.nodes.get(id)
    while (node && !visible.has(node.id)) node = index.nodes.get(node.parent)
    return node?.id
  }
  const pairs = new Map<string, ViewEdge>()
  const internal = new Map<string, Relation[]>()
  const represented: Relation[] = []
  for (const relation of data.relations) {
    if (scope && (!scope.has(relation.source) || !scope.has(relation.target))) continue
    if (filter.crossOnly && !relation.cross_course) continue
    if (filter.type && filter.type !== 'all' && relation.type !== filter.type) continue
    const source = representative(relation.source), target = representative(relation.target)
    if (!source || !target) continue
    represented.push(relation)
    if (source === target) { const list = internal.get(source) ?? []; list.push(relation); internal.set(source, list); continue }
    const key = [source, target].sort().join('|')
    const edge = pairs.get(key) ?? { id: 'semantic:' + key, source, target, kind: 'semantic', relations: [], aggregated: false, directed: false }
    edge.relations.push(relation); pairs.set(key, edge)
  }
  const nodes = [...visible].map(id => index.nodes.get(id)!)
  const edges: ViewEdge[] = [...pairs.values()].map(edge => {
    const first = edge.relations[0]!
    const aggregated = edge.relations.length !== 1 || first.source !== edge.source || first.target !== edge.target
    return { ...edge, aggregated, directed: !aggregated && first.directed !== false, cross_course: index.nodes.get(edge.source)!.course !== index.nodes.get(edge.target)!.course }
  })
  const semanticGroupCount = edges.length
  if (filter.showHierarchy) for (const node of nodes) if (visible.has(node.parent)) edges.push({
    id: 'hierarchy:' + node.id, source: node.parent, target: node.id, kind: 'hierarchy', relations: [], aggregated: false, directed: false,
  })
  return { nodes, edges, internal, represented, semanticGroupCount }
}
