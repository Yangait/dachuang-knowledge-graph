/* Stable course layout and curated relationship projection, migrated from the original G6 engine. */
import { Graph } from '@antv/g6'
import type { GraphData, NodeData, EdgeData, IEvent } from '@antv/g6'
import { createIndex, ancestors, descendants, defaultFilter, expandedForDepth, projectGraph } from './model'
import type { KnowledgeIndex } from './model'
import { BG, getPalette } from './theme'
import { layoutTopic, projectTopic, topicPlans, type TopicLayout } from './topicLayout'
import { topicStyles } from './topicStyles'
import type { CourseId, Theme, KnowledgeData, KnowledgeNode, Relation, ViewEdge, Point, GraphFilter, GraphState, ScopeDescriptor, KnowledgeGraphOptions, NodeInfo, EdgeInfo } from './types'

type Selection = { active: Set<string>; edges: Set<string>; selected: boolean }
type Box = [number, number, number, number]
function targetId(event: IEvent): string | undefined {
  if (!('target' in event) || !event.target || !('id' in event.target)) return undefined
  return typeof event.target.id === 'string' ? event.target.id : undefined
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}

export class KnowledgeGraph {
  static palette(theme: Theme = 'dark') { return getPalette(theme) }
  readonly graph: Graph
  readonly ready: Promise<void>
  readonly container: HTMLElement
  private readonly data: KnowledgeData
  private readonly index: KnowledgeIndex
  private readonly nodes: KnowledgeIndex['nodes']
  private readonly children: KnowledgeIndex['children']
  private readonly degree: KnowledgeIndex['degree']
  private readonly onNodeSelect: NonNullable<KnowledgeGraphOptions['onNodeSelect']>
  private readonly onEdgeSelect: NonNullable<KnowledgeGraphOptions['onEdgeSelect']>
  private readonly onChange: NonNullable<KnowledgeGraphOptions['onChange']>
  private readonly onError: NonNullable<KnowledgeGraphOptions['onError']>
  private theme: Theme
  private depth: 2 | 3 | 4 = 4
  private mode: GraphState['mode'] = 'all'
  private scope: Set<string> | null = null
  private scopeDescriptor: ScopeDescriptor = { kind: 'all' }
  private selectedId: string | null = null
  private selectedEdgeId: string | null = null
  private filter: GraphFilter = defaultFilter()
  private expanded: Set<string>
  private positions = new Map<string, Point>()
  private layoutCache = new Map<string, Map<string, Point>>()
  private currentLayoutKey = ''
  private topicLayout: TopicLayout | null = null
  private loading = true
  private destroyed = false
  private viewNodes: KnowledgeNode[] = []
  private viewEdges: ViewEdge[] = []
  private internal = new Map<string, Relation[]>()
  private represented: Relation[] = []
  private semanticGroupCount = 0
  private _queue: Promise<unknown> = Promise.resolve()
  private _styleTimer: ReturnType<typeof setTimeout> | undefined
  private _refreshing = false
  private _revision = 0
  private readonly cancelPending = new Set<() => void>()

  constructor(options: KnowledgeGraphOptions) {
    this.container = options.container
    this.data = options.data
    this.onNodeSelect = options.onNodeSelect ?? (() => {})
    this.onEdgeSelect = options.onEdgeSelect ?? (() => {})
    this.onChange = options.onChange ?? (() => {})
    this.onError = options.onError ?? (() => {})
    this.theme = options.theme === 'light' ? 'light' : 'dark'
    this.index = createIndex(this.data)
    this.nodes = this.index.nodes; this.children = this.index.children; this.degree = this.index.degree
    this.expanded = expandedForDepth(this.index, 4)
    this.container.style.background = BG[this.theme]
    this.graph = new Graph({
      container: this.container, data: { nodes: [], edges: [] },
      animation: false, autoResize: false, padding: this._padding(), zoomRange: [0.08, 8],
      node: { type: d => String(d.data?.kind).startsWith('topic-') ? 'rect' : d.data?.kind === 'module' ? 'diamond' : 'circle' },
      edge: { type: d => d.data?.kind === 'topic-edge' ? 'polyline' : d.data?.curved ? 'quadratic' : 'line' },
      behaviors: [
        { type: 'drag-canvas', key: 'drag-canvas' },
        { type: 'zoom-canvas', key: 'zoom-canvas', sensitivity: 0.8 },
        { type: 'drag-element', key: 'drag-element', enable: () => this.scopeDescriptor.kind !== 'theme' },
      ],
    })
    this._bindEvents()
    this.ready = this._enqueue(() => this._rebuild(true))
  }
  private _cancelled() { return new DOMException('图谱已卸载', 'AbortError') }
  private _assertAlive() { if (this.destroyed) throw this._cancelled() }
  private _enqueue<T>(task: () => Promise<T>): Promise<T> {
    const promise = this._queue.catch(() => {}).then(() => { this._assertAlive(); return task() })
    this._queue = promise
    // Attach a rejection handler for event-originated work, while callers can still await failures.
    void promise.catch((cause: unknown) => {
      if (this.destroyed) return
      this.loading = false; this._emit()
      this.onError(cause instanceof Error ? cause : new Error(String(cause)))
    })
    return promise
  }
  private _yield(): Promise<void> {
    return new Promise(resolve => {
      const finish = () => { clearTimeout(timer); this.cancelPending.delete(finish); resolve() }
      const timer = setTimeout(finish, 0)
      this.cancelPending.add(finish)
    })
  }
  private _padding(): [number, number, number, number] {
    const mobile = window.innerWidth <= 760
    const height = this.container.clientHeight || 800
    return mobile
      ? [Math.min(120, height * 0.23), 24, Math.min(150, height * 0.27), 24]
      : [Math.min(110, height * 0.23), 50, Math.min(110, height * 0.23), 50]
  }
  private async _fitView() {
    this._assertAlive()
    this.graph.setOptions({ padding: this._padding() })
    await this.graph.fitView({ when: 'always' }, false)
    this._assertAlive()
  }
  private _getZoom() {
    if (this.destroyed) return 1
    try { return this.graph.getZoom() || 1 } catch { return 1 }
  }
  private _notifyNode(id: string) {
    if (this.destroyed) return
    const node = this.getNode(id)
    if (node) this.onNodeSelect(node)
  }
  private _bindEvents() {
    this.graph.on('node:click', (e: IEvent) => {
      const id = targetId(e)
      if (this.destroyed || !id || !this.nodes.has(id)) return
      void this._enqueue(async () => {
        this.selectedId = id; this.selectedEdgeId = null
        await this._refreshStyles(); this._notifyNode(id); this._emit()
      })
    })
    this.graph.on('node:dblclick', (e: IEvent) => { const id = targetId(e); if (!this.destroyed && id) void this.toggle(id) })
    this.graph.on('edge:click', (e: IEvent) => {
      if (this.destroyed) return
      const edge = this.viewEdges.find(item => item.id === targetId(e))
      if (!edge) return
      void this._enqueue(async () => {
        this.selectedId = null; this.selectedEdgeId = edge.id
        await this._refreshStyles()
        if (!this.destroyed) this.onEdgeSelect(this._edgeInfo(edge))
        this._emit()
      })
    })
    this.graph.on('canvas:click', () => { if (!this.destroyed) void this.clearSelection() })
    this.graph.on('node:dragend', (e: IEvent) => {
      const id = targetId(e)
      if (this.destroyed || !id) return
      const datum = this.graph.getNodeData(id)
      if (typeof datum.style?.x === 'number' && typeof datum.style.y === 'number') {
        const point = { x: datum.style.x, y: datum.style.y }
        this.positions.set(id, point)
        this.layoutCache.get(this.currentLayoutKey)?.set(id, point)
      }
    })
    this.graph.on('aftertransform', () => {
      if (this.destroyed) return
      this._emit(); clearTimeout(this._styleTimer)
      this._styleTimer = setTimeout(() => {
        if (!this.loading && !this.destroyed) void this._enqueue(() => this._refreshStyles())
      }, 100)
    })
    this.graph.on('node:pointerover', (e: IEvent) => {
      if (this.destroyed) return
      const id = targetId(e)
      const node = id && this.nodes.get(id)
      if (node) this.container.setAttribute('title', node.label + (this.scopeDescriptor.kind !== 'theme' && this.children.has(node.id) ? ' · 双击展开或收起' : ' · 点击查看关系'))
    })
    this.graph.on('node:pointerout', () => { if (!this.destroyed) this.container.removeAttribute('title') })
  }
  private _ancestors(id: string) { return ancestors(this.index, id) }
  private _descendants(id: string) { return descendants(this.index, id) }
  private _moduleOf(id: string) {
    let node = this.nodes.get(id)
    while (node && node.kind !== 'module' && node.kind !== 'course') node = this.nodes.get(node.parent)
    return node?.id ?? null
  }
  private _makeView() {
    const projected = this.scopeDescriptor.kind === 'theme' && this.scope
      ? projectTopic(this.data, this.scope, this.filter)
      : projectGraph(this.data, this.index, this.expanded, this.scope, this.filter)
    this.viewNodes = projected.nodes; this.viewEdges = projected.edges
    this.internal = projected.internal; this.represented = projected.represented
    this.semanticGroupCount = projected.semanticGroupCount
    if (this.selectedId && !this.viewNodes.some(node => node.id === this.selectedId)) this.selectedId = null
    if (this.selectedEdgeId && !this.viewEdges.some(edge => edge.id === this.selectedEdgeId)) this.selectedEdgeId = null
  }
    async _computeLayout() {
      this.topicLayout = null
      const plan = this.scopeDescriptor.kind === 'theme' && this.scopeDescriptor.id ? topicPlans[this.scopeDescriptor.id] : undefined
      if (plan && this.scope) {
        const allRelations = this.data.relations.filter(r => this.scope!.has(r.source) && this.scope!.has(r.target))
        this.topicLayout = layoutTopic(plan, this.viewNodes, allRelations)
        this.positions = new Map(this.topicLayout.positions)
        this.currentLayoutKey = `topic:${this.scopeDescriptor.id}`
        return
      }
      const key = this.viewNodes.map(n => n.id).join(',');
      this.currentLayoutKey = key;
      const cached = this.layoutCache.get(key);
      if (cached) { this.positions = new Map(cached); return; }
      const n = this.viewNodes.length;
      if (!n) { this.positions = new Map(); return; }
      const courses = this.data.courses.filter(c => this.viewNodes.some(n => n.course === c.id));
      const activeCourse = new Map(courses.map((c, i) => [c.id, i]));
      const full = n > 180;
      const multiRadius = full ? 520 : n > 40 ? 255 : 155;
      const fixedCenters: Record<CourseId, [number, number]> = { dm: [-450, -390], de: [380, -390], co: [560, 200], os: [90, 570], c: [-500, 360], cp: [-80, -10] };
      const centers = new Map<CourseId, [number, number]>(courses.map((c, i) => {
        const a = i / courses.length * Math.PI * 2 - Math.PI / 2;
        return [c.id, full && courses.length === 6 ? fixedCenters[c.id] : courses.length === 1 ? [0, 0] : [Math.cos(a) * multiRadius * 1.15, Math.sin(a) * multiRadius]];
      }));
      const modules = new Map<CourseId, KnowledgeNode[]>();
      for (const c of courses) modules.set(c.id, this.viewNodes.filter(n => n.kind === 'module' && n.course === c.id));
      const targets = new Map<string, [number, number]>();
      for (const c of courses) {
        const center = centers.get(c.id)!;
        targets.set('course.' + c.id, center);
        const list = modules.get(c.id)!;
        list.forEach((m, i) => {
          const a = i / list.length * Math.PI * 2 + hash(c.id) * 3;
          const radius = full ? 160 + 60 * hash(m.id) : 85 + 30 * hash(m.id);
          targets.set(m.id, [center[0] + Math.cos(a) * radius, center[1] + Math.sin(a) * radius]);
        });
      }
      const points = this.viewNodes.map((node, i) => {
        const center = centers.get(node.course) || [0, 0];
        let target = targets.get(node.id);
        if (!target) {
          const parent = targets.get(this._moduleOf(node.id) ?? '') || center;
          const angle = hash(node.id + 'a') * Math.PI * 2;
          const radius = Math.sqrt(hash(node.id + 'r')) * (full ? 135 : 85) + 15;
          target = [parent[0] + Math.cos(angle) * radius, parent[1] + Math.sin(angle) * radius];
        }
        return { node, x: target[0], y: target[1], tx: target[0], ty: target[1], vx: 0, vy: 0, course: activeCourse.get(node.course) };
      });
      const indices = new Map(points.map((p, i) => [p.node.id, i]));
      const links: {a: number; b: number; hierarchy: boolean; cross: boolean}[] = [];
      for (const e of this.viewEdges) {
        if (indices.has(e.source) && indices.has(e.target)) links.push({ a: indices.get(e.source)!, b: indices.get(e.target)!, hierarchy: e.kind === 'hierarchy', cross: !!e.cross_course });
      }
      // Hierarchy affects positioning even if the user hides its drawn edges.
      if (!this.filter.showHierarchy) for (const p of points) if (indices.has(p.node.parent)) links.push({ a: indices.get(p.node.parent)!, b: indices.get(p.node.id)!, hierarchy: true, cross: false });
      const iterations = n < 10 ? 0 : full ? 220 : 180;
      for (let step = 0; step < iterations; step++) {
        const alpha = 1 - step / iterations * 0.88;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = points[i], b = points[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          if (!dx && !dy) { dx = 0.2; dy = 0.1; }
          const d2 = dx * dx + dy * dy + 25;
          if (d2 > 220000) continue;
          const force = (full ? 95 : 155) * alpha / d2;
          const fx = dx * force, fy = dy * force;
          a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
          const min = a.node.kind === 'course' || b.node.kind === 'course' ? 47 : 25;
          if (d2 < min * min) {
            const d = Math.sqrt(d2);
            const push = (min - d) * 0.18 / d;
            a.vx += dx * push; a.vy += dy * push;
            b.vx -= dx * push; b.vy -= dy * push;
          }
        }
        for (const l of links) {
          const a = points[l.a], b = points[l.b];
          const dx = b.x - a.x, dy = b.y - a.y, dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const parentIsCourse = a.node.kind === 'course' || b.node.kind === 'course';
          const ideal = l.cross ? full ? 550 : 220 : l.hierarchy ? parentIsCourse ? full ? 190 : 115 : 65 : 78;
          const strength = (l.cross ? 0.0025 : l.hierarchy ? parentIsCourse ? 0.003 : 0.012 : 0.018) * alpha;
          const force = (dist - ideal) / dist * strength;
          a.vx += dx * force; a.vy += dy * force;
          b.vx -= dx * force; b.vy -= dy * force;
        }
        for (const p of points) {
          if (p.node.kind === 'course') { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; continue; }
          const center = centers.get(p.node.course)!;
          const anchor = p.node.kind === 'module' ? 0.012 : 0.003;
          p.vx += (p.tx - p.x) * anchor * alpha + (center[0] - p.x) * 0.001 * alpha;
          p.vy += (p.ty - p.y) * anchor * alpha + (center[1] - p.y) * 0.001 * alpha;
          p.vx *= 0.72; p.vy *= 0.72;
          p.x += clamp(p.vx, -12, 12); p.y += clamp(p.vy, -12, 12);
        }
        if (step % 30 === 29) await this._yield();
        if (this.destroyed) return;
      }
      this.positions = new Map(points.map(p => [p.node.id, { x: p.x, y: p.y }]));
      this.layoutCache.set(key, new Map(this.positions));
    }
    _selection() {
      const active = new Set<string>(), edges = new Set<string>();
      if (this.selectedId) {
        active.add(this.selectedId);
        if (['course', 'module'].includes(this.nodes.get(this.selectedId)?.kind ?? '')) for (const id of this._descendants(this.selectedId)) active.add(id);
        const initial = new Set(active);
        for (const e of this.viewEdges) if (initial.has(e.source) || initial.has(e.target)) {
          edges.add(e.id); active.add(e.source); active.add(e.target);
        }
      } else if (this.selectedEdgeId) {
        const e = this.viewEdges.find(x => x.id === this.selectedEdgeId);
        if (e) { active.add(e.source); active.add(e.target); edges.add(e.id); }
      }
      for (const id of [...active]) for (const p of this._ancestors(id)) active.add(p);
      return { active, edges, selected: !!this.selectedId || !!this.selectedEdgeId };
    }
    _labelIds(selection: Selection, zoom: number) {
      const visible = new Set<string>();
      const count = this.viewNodes.length;
      const candidates = this.viewNodes.filter(n => {
        if (n.kind === 'course' || n.id === this.selectedId) return true;
        if (selection.selected && selection.active.has(n.id) && count < 100) return true;
        if (this.filter.labels) return true;
        if (n.kind === 'module') return zoom > 0.9 || count < 90;
        return zoom > 1.7 || count < 28 || (zoom > 1.1 && (this.degree.get(n.id) || 0) >= 6);
      });
      candidates.sort((a, b) => {
        const score = (n: KnowledgeNode) => (n.id === this.selectedId ? 10000 : 0) + (n.kind === 'course' ? 5000 : n.kind === 'module' ? 500 : 0) + (this.degree.get(n.id) || 0);
        return score(b) - score(a);
      });
      const occupied: Box[] = [];
      for (const n of candidates) {
        const p = this.positions.get(n.id); if (!p) continue;
        const course = n.kind === 'course', module = n.kind === 'module', selected = n.id === this.selectedId;
        const degree = this.degree.get(n.id) || 0;
        const baseSize = course ? 25 : module ? 13 : 6.5 + Math.min(7, Math.sqrt(degree) * 1.55);
        const diameter = Math.max(baseSize, (course ? 10 : module ? 4.5 : 3.2) / zoom) + (selected ? 5 : 0);
        const fontSize = course ? Math.max(13 / zoom, 16 / Math.max(0.4, zoom)) : (selected ? 14 : 12) / Math.max(0.4, zoom);
        const glyphWidth = [...n.label].reduce((sum, char) => sum + (/[^\x00-\x7F]/.test(char) ? 1 : 0.58), 0);
        const width = Math.min(glyphWidth * fontSize, 250 / zoom) + 12 / zoom;
        const height = fontSize + 10 / zoom;
        const top = p.y + diameter / 2 + (course ? 12 : 7) / zoom - 3 / zoom;
        const box: Box = [p.x - width / 2, top, p.x + width / 2, top + height];
        const collision = occupied.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
        if (selected || !collision) { occupied.push(box); visible.add(n.id); }
      }
      return visible;
    }
    _styles(): Required<Pick<GraphData, 'nodes' | 'edges'>> {
      if (this.topicLayout) return topicStyles(this.data, this.topicLayout, this.viewNodes, this.viewEdges, this.theme, this.selectedId, this.selectedEdgeId, this._getZoom())
      const zoom = Math.max(this._getZoom(), 0.08);
      const dark = this.theme === 'dark', palette = KnowledgeGraph.palette(this.theme);
      const selection = this._selection();
      const labels = this._labelIds(selection, zoom);
      const nodes: NodeData[] = this.viewNodes.map(n => {
        const color = palette[n.course];
        const course = n.kind === 'course', module = n.kind === 'module';
        const selected = n.id === this.selectedId;
        const active = !selection.selected || selection.active.has(n.id);
        const degree = this.degree.get(n.id) || 0;
        const baseSize = course ? 25 : module ? 13 : 6.5 + Math.min(7, Math.sqrt(degree) * 1.55);
        const fontSize = course ? Math.max(13 / zoom, 16 / Math.max(0.4, zoom)) : (selected ? 14 : 12) / Math.max(0.4, zoom);
        const size = Math.max(baseSize, (course ? 10 : module ? 4.5 : 3.2) / zoom);
        return { id: n.id, data: { kind: n.kind, course: n.course }, style: {
          ...this.positions.get(n.id), size: size + (selected ? 5 : 0),
          fill: module ? BG[this.theme] : color, stroke: selected ? dark ? '#ffffff' : '#172033' : color,
          lineWidth: (selected ? 2.4 : module ? 1.5 : course ? 2 : 0.5) / Math.max(0.65, zoom),
          opacity: active ? 1 : dark ? 0.16 : 0.2,
          halo: course || selected, haloFill: color, haloStroke: color,
          haloLineWidth: (selected ? 10 : 7) / Math.max(0.65, zoom), haloFillOpacity: 0.05, haloStrokeOpacity: 0.1,
          label: labels.has(n.id) && active, labelText: n.label,
          labelPlacement: 'bottom', labelOffsetY: (course ? 12 : 7) / zoom,
          labelFontSize: fontSize, labelFontWeight: course || selected ? 600 : 400,
          labelFontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
          labelFill: course ? color : dark ? '#d9dce9' : '#29364b',
          labelBackground: true, labelBackgroundFill: BG[this.theme], labelBackgroundFillOpacity: 0.88,
          labelPadding: [2, 4], labelBorderRadius: 3,
          labelMaxWidth: 250 / zoom, labelWordWrap: false,
          cursor: 'pointer', zIndex: selected ? 20 : course ? 12 : module ? 7 : 5,
          increasedLineWidthForHitTesting: Math.max(6, 14 / zoom)
        }};
      });
      // Coarse chords bend away from their centre; collision filtering avoids
      // unreadable stacks while every edge remains selectable for its full count.
      const edgeLabelBoxes: Box[] = [];
      const edges: EdgeData[] = this.viewEdges.slice().sort((a, b) =>
        Number(b.id === this.selectedEdgeId) - Number(a.id === this.selectedEdgeId) || b.relations.length - a.relations.length
      ).map(e => {
        const hierarchy = e.kind === 'hierarchy';
        const active = selection.edges.has(e.id);
        const selected = this.selectedEdgeId === e.id;
        const source = this.nodes.get(e.source)!, color = palette[source.course];
        const count = e.relations.length;
        const coarse = e.aggregated;
        let opacity = hierarchy ? dark ? 0.16 : 0.18 : e.cross_course ? dark ? 0.38 : 0.35 : dark ? 0.26 : 0.32;
        if (selection.selected) opacity = active ? hierarchy ? 0.4 : 0.92 : 0.045;
        const curved = coarse && this.viewNodes.length <= 12;
        if (curved && !selection.selected) opacity = dark ? 0.65 : 0.7;
        const a = this.positions.get(e.source)!, b = this.positions.get(e.target)!;
        const middle = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        let controlPoint: [number, number] | undefined;
        if (curved) {
          const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy) || 1;
          const normal = [-dy / distance, dx / distance];
          const sign = middle[0] * normal[0] + middle[1] * normal[1] >= 0 ? 1 : -1;
          const bend = (distance > 260 ? 70 : 28) * sign;
          controlPoint = [middle[0] + normal[0] * bend, middle[1] + normal[1] * bend];
        }
        const labelText = coarse || count > 1 ? count + ' 条关系' : e.relations[0]?.label || '';
        let showLabel = !hierarchy && (selected || curved);
        if (showLabel) {
          const x = curved ? (middle[0] + controlPoint![0]) / 2 : middle[0];
          const y = (curved ? (middle[1] + controlPoint![1]) / 2 : middle[1]) - 5 / zoom;
          const halfWidth = (labelText.length * 6.5 + 12) / (2 * zoom), halfHeight = 11 / zoom;
          const box: Box = [x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight];
          const collision = edgeLabelBoxes.some(r => box[0] < r[2] && box[2] > r[0] && box[1] < r[3] && box[3] > r[1]);
          if (collision && !selected) showLabel = false;
          else edgeLabelBoxes.push(box);
        }
        return { id: e.id, source: e.source, target: e.target, data: { kind: e.kind, curved }, style: {
          controlPoint,
          stroke: selected ? dark ? '#ffffff' : '#152641' : hierarchy ? dark ? '#9499b2' : '#79859a' : color,
          lineWidth: (selected ? 2 : active ? 1.5 : hierarchy ? 0.7 : coarse ? 1.1 + Math.min(2.5, Math.log2(count + 1) * 0.45) : 0.85) / Math.max(0.55, zoom),
          opacity, lineDash: hierarchy ? [3 / zoom, 5 / zoom] : [],
          endArrow: !hierarchy && e.directed && (active || zoom > 1.2), endArrowSize: 5 / Math.max(0.6, zoom),
          label: showLabel, labelText,
          labelFontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
          labelFontSize: 12 / Math.max(0.4, zoom), labelFill: dark ? '#e4e7f2' : '#25324a',
          labelBackground: true, labelBackgroundFill: BG[this.theme], labelPadding: [3, 5], labelBorderRadius: 3,
          labelAutoRotate: false, labelOffsetY: -5 / zoom,
          cursor: 'pointer', increasedLineWidthForHitTesting: 8 / zoom,
          zIndex: selected ? 4 : active ? 3 : hierarchy ? 0 : 1
        }};
      });
      return { nodes, edges };
    }

  private async _refreshStyles() {
    if (this.destroyed || !this.viewNodes.length || this._refreshing) return
    this._refreshing = true
    try {
      const data = this._styles()
      this.graph.updateNodeData(data.nodes); this.graph.updateEdgeData(data.edges)
      await this.graph.draw()
      this._assertAlive()
    } finally { this._refreshing = false }
  }
  private async _rebuild(fit = true) {
    this._assertAlive(); this.loading = true; this._emit(); this._makeView()
    await this._computeLayout(); this._assertAlive()
    this.graph.setData(this._styles())
    await this.graph.render(); this._assertAlive()
    if (fit && this.viewNodes.length) await this._fitView()
    this._assertAlive(); await this._refreshStyles(); this._assertAlive()
    this.loading = false; this._revision++; this._emit()
  }
  private _edgeInfo(edge: ViewEdge): EdgeInfo {
    return { id: edge.id, source: edge.source, target: edge.target, kind: edge.kind,
      aggregated: edge.aggregated, directed: edge.directed, relations: edge.relations.slice() }
  }
  private _emit() { if (!this.destroyed) this.onChange(this.getState()) }
  getNode(id: string): NodeInfo | undefined {
    const node = this.nodes.get(id)
    if (!node) return undefined
    const childIds = this._descendants(id), set = new Set([id, ...childIds])
    return { ...node, canExpand: !!this.children.get(id)?.length,
      expanded: this.expanded.has(id), childCount: this.children.get(id)?.length ?? 0,
      descendantCount: childIds.length, internalRelationCount: this.internal.get(id)?.length ?? 0,
      relationCount: this.data.relations.filter(relation => set.has(relation.source) || set.has(relation.target)).length }
  }
  getState(): GraphState {
    const selectedEdge = this.viewEdges.find(edge => edge.id === this.selectedEdgeId)
    return {
      visibleNodes: this.viewNodes.length, visibleEdges: this.viewEdges.length,
      semanticEdges: this.represented.length, semanticGroups: this.semanticGroupCount,
      hierarchyEdges: this.viewEdges.filter(edge => edge.kind === 'hierarchy').length,
      internalGroups: this.internal.size, representedRelations: this.represented.length,
      zoom: this._getZoom(), depth: this.depth, mode: this.mode, scope: { ...this.scopeDescriptor },
      selectedId: this.selectedId, selectedEdgeId: this.selectedEdgeId,
      selectedEdge: selectedEdge ? this._edgeInfo(selectedEdge) : null,
      filter: { ...this.filter }, nodeIds: this.viewNodes.map(node => node.id), expandedIds: [...this.expanded],
      totalNodes: this.nodes.size, totalRelations: this.data.relations.length,
      loading: this.loading, theme: this.theme, revision: this._revision, renderer: 'AntV G6 5.1.1',
      internalRelationCount: [...this.internal.values()].reduce((sum, relations) => sum + relations.length, 0),
    }
  }
  setDepth(depth: 2 | 3 | 4): Promise<void> {
    return this._enqueue(async () => {
      this.depth = [2, 3, 4].includes(depth) ? depth : 4
      this.mode = this.depth === 4 ? 'all' : 'hierarchy'
      this.scope = null; this.scopeDescriptor = { kind: 'all' }
      this.expanded = expandedForDepth(this.index, this.depth)
      this.selectedId = this.selectedEdgeId = null
      await this._rebuild(true)
    })
  }
  toggle(id: string): Promise<void> {
    return this._enqueue(async () => {
      if (this.scopeDescriptor.kind === 'theme' || !this.children.has(id)) return
      if (this.expanded.has(id)) this.expanded.delete(id); else this.expanded.add(id)
      this.mode = this.scope ? this.mode : 'hierarchy'
      await this._rebuild(true); this._notifyNode(id)
    })
  }
  focus(id: string, options: { neighbors?: boolean } = {}): Promise<void> {
    return this._enqueue(async () => {
      const node = this.nodes.get(id)
      if (!node) return
      if (options.neighbors) {
        const ids = new Set([id])
        if (node.kind === 'course' || node.kind === 'module') for (const child of this._descendants(id)) ids.add(child)
        const seed = new Set(ids)
        for (const relation of this.data.relations) if (seed.has(relation.source) || seed.has(relation.target)) {
          ids.add(relation.source); ids.add(relation.target)
        }
        this.scope = ids; this.mode = 'neighbors'; this.depth = 4
        this.scopeDescriptor = { kind: 'neighbors', id, label: node.label }
        this.expanded = expandedForDepth(this.index, 4)
        this.selectedId = id; this.selectedEdgeId = null
        await this._rebuild(true)
      } else {
        const leavingScope = !!this.scope && !this.scope.has(id)
        if (leavingScope) { this.scope = null; this.mode = 'all'; this.scopeDescriptor = { kind: 'all' } }
        for (const parent of this._ancestors(id)) this.expanded.add(parent)
        this.selectedId = id; this.selectedEdgeId = null
        if (leavingScope || !this.viewNodes.some(item => item.id === id)) await this._rebuild(false)
        else await this._refreshStyles()
        this._assertAlive()
        const zoom = this.scopeDescriptor.kind === 'theme' ? .85 : node.kind === 'course' ? 0.7 : node.kind === 'module' ? 1.1 : 1.65
        await this.graph.zoomTo(Math.max(this._getZoom(), zoom), false); this._assertAlive()
        await this.graph.focusElement(id, false); this._assertAlive()
        await this._refreshStyles()
      }
      this._notifyNode(id); this._emit()
    })
  }
  setScope(ids: string[], scope: ScopeDescriptor = { kind: 'all' }): Promise<void> {
    return this._enqueue(async () => {
      this.scope = new Set(ids.filter(id => this.nodes.has(id)))
      this.scopeDescriptor = { ...scope }
      if (scope.kind === 'theme') { this.filter.crossOnly = false; this.filter.type = '' }
      this.mode = 'scope'; this.depth = 4; this.selectedId = this.selectedEdgeId = null
      this.expanded = expandedForDepth(this.index, 4)
      await this._rebuild(true)
    })
  }
  showAll() { return this.setDepth(4) }
  setFilter(filter: Partial<GraphFilter>): Promise<void> {
    return this._enqueue(async () => {
      const prior = { ...this.filter }; Object.assign(this.filter, filter)
      const topology = prior.crossOnly !== this.filter.crossOnly || prior.type !== this.filter.type || prior.showHierarchy !== this.filter.showHierarchy
      if (topology) await this._rebuild(false)
      else { await this._refreshStyles(); this._emit() }
    })
  }
  readable() { return this.readSection(0) }
  readSection(section: number) { return this._enqueue(async () => {
    const band = this.topicLayout?.sections[section]
    if (!band) return
    await this.graph.zoomTo(.85, false); this._assertAlive()
    const origin = this.graph.getViewportByCanvas([band.x - band.width / 2, 0])
    await this.graph.translateBy([18 - origin[0], (window.innerWidth <= 760 ? 176 : 130) - origin[1]], false)
    this._assertAlive(); await this._refreshStyles(); this._emit()
  }) }
  fit() { return this._enqueue(async () => { await this._fitView(); await this._refreshStyles(); this._emit() }) }
  zoomBy(factor: number) { return this._enqueue(async () => { await this.graph.zoomBy(factor, false); this._assertAlive(); await this._refreshStyles(); this._emit() }) }
  panBy(offset: [number, number]) { return this._enqueue(async () => { await this.graph.translateBy(offset, false); this._assertAlive(); this._emit() }) }
  clearSelection() { return this._enqueue(async () => { this.selectedId = this.selectedEdgeId = null; await this._refreshStyles(); this._emit() }) }
  setTheme(theme: Theme) { return this._enqueue(async () => { this.theme = theme === 'light' ? 'light' : 'dark'; this.container.style.background = BG[this.theme]; await this._refreshStyles(); this._emit() }) }
  resize() {
    return this._enqueue(async () => {
      const { clientWidth: width, clientHeight: height } = this.container
      if (width <= 0 || height <= 0) return
      this.graph.resize(width, height)
      this.graph.setOptions({ padding: this._padding() })
      await this._refreshStyles(); this._emit()
    })
  }
  reset() {
    return this._enqueue(async () => {
      this.scope = null; this.scopeDescriptor = { kind: 'all' }; this.mode = 'all'; this.depth = 4
      this.selectedId = this.selectedEdgeId = null
      this.filter = defaultFilter(); this.expanded = expandedForDepth(this.index, 4)
      await this._rebuild(true)
    })
  }
  exportPNG(): Promise<string> {
    return this._enqueue(async () => {
      const source = await this.graph.toDataURL({ mode: 'viewport', type: 'image/png' })
      this._assertAlive()
      const theme = this.theme
      return new Promise<string>((resolve, reject) => {
        const image = new Image()
        const cleanup = () => { image.onload = null; image.onerror = null; this.cancelPending.delete(cancel) }
        const cancel = () => { cleanup(); image.src = ''; reject(this._cancelled()) }
        this.cancelPending.add(cancel)
        image.onload = () => {
          cleanup()
          if (this.destroyed) { reject(this._cancelled()); return }
          try {
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth; canvas.height = image.naturalHeight
            const context = canvas.getContext('2d')
            if (!context) throw new Error('当前浏览器无法导出图片。')
            context.fillStyle = BG[theme]; context.fillRect(0, 0, canvas.width, canvas.height)
            context.drawImage(image, 0, 0); resolve(canvas.toDataURL('image/png'))
          } catch (error) { reject(error) }
        }
        image.onerror = () => { cleanup(); reject(new Error('导出图片失败，请重试。')) }
        image.src = source
      })
    })
  }
  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    clearTimeout(this._styleTimer)
    for (const cancel of [...this.cancelPending]) cancel()
    this.cancelPending.clear()
    this.container.removeAttribute('title')
    this.graph.destroy()
    this.layoutCache.clear(); this.positions.clear()
  }
}
export default KnowledgeGraph
