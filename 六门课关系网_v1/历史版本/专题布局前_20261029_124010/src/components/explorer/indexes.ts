import type { CourseId, KnowledgeData, KnowledgeNode, NodeKind } from '../../graph/types'

export const kindLabels: Record<NodeKind, string> = {
  course: '课程', module: '模块', concept: '知识点', detail: '细分知识点',
}

/** Build lightweight lookup indexes without making the graph data reactive. */
export function buildKnowledgeIndex(data: KnowledgeData) {
  const nodes = new Map<string, KnowledgeNode>(data.nodes.map(node => [node.id, node]))
  for (const course of data.courses) {
    nodes.set(`course.${course.id}`, {
      id: `course.${course.id}`, label: course.label, kind: 'course',
      course: course.id, parent: `domain.${course.domain}`, aliases: [], source_refs: [],
    })
  }
  const children = new Map<string, KnowledgeNode[]>()
  for (const node of nodes.values()) {
    const siblings = children.get(node.parent) ?? []
    siblings.push(node)
    children.set(node.parent, siblings)
  }
  const courseLabels = Object.fromEntries(data.courses.map(course => [course.id, course.label])) as Record<CourseId, string>
  const sources = new Map(data.sources.map(source => [source.id, source]))
  return { nodes, children, courseLabels, sources }
}

export type KnowledgeIndex = ReturnType<typeof buildKnowledgeIndex>

export function descendantIds(id: string, children: ReadonlyMap<string, readonly KnowledgeNode[]>): string[] {
  const result = new Set<string>()
  const visit = (current: string) => {
    if (result.has(current)) return
    result.add(current)
    for (const child of children.get(current) ?? []) visit(child.id)
  }
  visit(id)
  return [...result]
}

export function nodePath(id: string, index: KnowledgeIndex, data: KnowledgeData): string[] {
  const path: string[] = []
  const visited = new Set<string>()
  let node = index.nodes.get(id)
  while (node && !visited.has(node.id)) {
    visited.add(node.id)
    path.unshift(node.label)
    const domain = data.domains.find(domain => `domain.${domain.id}` === node?.parent)
    if (domain) path.unshift(domain.label)
    node = index.nodes.get(node.parent)
  }
  return path
}

export function safeSourceUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url)
    return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : undefined
  } catch { return undefined }
}
