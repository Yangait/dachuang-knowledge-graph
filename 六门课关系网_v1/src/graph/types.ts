export type Theme = 'dark' | 'light'
export type CourseId = 'dm' | 'de' | 'co' | 'c' | 'cp' | 'os' | 'ds' | 'net' | 'db' | 'se' | 'cloud' | 'sec' | 'prob' | 'la' | 'ai' | 'gfx' | 'ip' | 'mining' | 'ddb' | 'emb' | 'iot' | 'micro' | 'asm' | 'calc' | 'phys' | 'analog'
export type NodeKind = 'course' | 'module' | 'concept' | 'detail'
export interface KnowledgeNode {
  id: string
  label: string
  kind: NodeKind
  course: CourseId
  parent: string
  aliases: string[]
  source_refs: string[]
  origin?: string
  original_labels?: string[]
}
export interface Relation {
  id: string
  source: string
  target: string
  type: string
  label: string
  directed: boolean
  condition: string
  source_refs: string[]
  cross_course: boolean
}
export interface KnowledgeCourse { id: CourseId; label: string; domain: string; color: string }
export interface KnowledgeSource { id: string; title: string; url: string; note: string }
export interface TopicSupportBranch { anchor: string; title: string; node_ids: string[] }
export interface KnowledgeTheme { id: string; title: string; note: string; node_ids: string[]; support_branches?: TopicSupportBranch[] }
export interface KnowledgeData {
  title: string
  version: string
  domains: {id: string; label: string}[]
  courses: KnowledgeCourse[]
  relation_types: Record<string, string>
  nodes: KnowledgeNode[]
  relations: Relation[]
  sources: KnowledgeSource[]
  themes: KnowledgeTheme[]
  stats: {courses: number; modules: number; knowledge_points: number; semantic_relations: number; cross_course_relations: number; hierarchy_links: number; sources: number; changes: number; hierarchy_only_points: number; course_pairs: {courses: string[]; count: number}[]}
}
export interface GraphFilter { crossOnly: boolean; type: string; showHierarchy: boolean; labels: boolean }
export interface ScopeDescriptor { kind: 'all' | 'course' | 'theme' | 'module' | 'neighbors'; id?: string; label?: string }
export interface EdgeInfo {
  id: string
  source: string
  target: string
  kind: 'semantic' | 'hierarchy'
  aggregated: boolean
  directed: boolean
  relations: Relation[]
}
export interface ViewEdge extends EdgeInfo { cross_course?: boolean }
export interface NodeInfo extends KnowledgeNode { canExpand: boolean; expanded: boolean; childCount: number; descendantCount: number; internalRelationCount: number; relationCount: number }
export interface GraphState {
  visibleNodes: number; visibleEdges: number; semanticEdges: number; semanticGroups: number
  hierarchyEdges: number; internalGroups: number; representedRelations: number
  zoom: number; depth: 2 | 3 | 4; mode: 'all' | 'hierarchy' | 'scope' | 'neighbors'
  scope: ScopeDescriptor; selectedId: string | null; selectedEdgeId: string | null; selectedEdge: EdgeInfo | null
  filter: GraphFilter; nodeIds: string[]; expandedIds: string[]
  totalNodes: number; totalRelations: number; loading: boolean; theme: Theme; revision: number
  renderer: string; internalRelationCount: number
}
export interface KnowledgeGraphOptions {
  container: HTMLElement; data: KnowledgeData; theme?: Theme
  onNodeSelect?: (node: NodeInfo) => void
  onEdgeSelect?: (edge: EdgeInfo) => void
  onChange?: (state: GraphState) => void
  onError?: (error: Error) => void
}
export interface Point { x: number; y: number }
