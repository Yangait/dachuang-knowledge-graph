/* 知络网络引擎 · AntV G6 5.1.1
 * Curated relationships remain immutable. Hierarchy is a separate edge category.
 * A deterministic, constrained force pass provides stable course communities;
 * G6 handles drawing, hit testing, dragging, zooming, and image export.
 */
(function (global) {
  'use strict';
  const DARK = { dm: '#b99aff', de: '#eeb76a', co: '#63d5c6', c: '#73acff', cp: '#ee8ba8', os: '#bdd775' };
  const LIGHT = { dm: '#7150a8', de: '#a65d1b', co: '#197c69', c: '#2868b2', cp: '#b34572', os: '#667126' };
  const BG = { dark: '#10111b', light: '#f7f9fc' };
  const tick = () => new Promise(resolve => setTimeout(resolve, 0));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return (h >>> 0) / 4294967295;
  }
  class KnowledgeGraph {
    static palette(theme = 'dark') { return { ...(theme === 'light' ? LIGHT : DARK) }; }
    constructor(options) {
      if (!global.G6 || !global.G6.Graph) throw new Error('关系图组件未加载，请重新打开完整网页。');
      this.container = options.container;
      if (typeof this.container === 'string') this.container = document.getElementById(this.container);
      if (!this.container) throw new Error('找不到关系图画布。');
      this.data = options.data;
      this.onNodeSelect = options.onNodeSelect || (() => {});
      this.onEdgeSelect = options.onEdgeSelect || (() => {});
      this.onChange = options.onChange || (() => {});
      this.onError = options.onError || (() => {});
      this.theme = options.theme === 'light' ? 'light' : 'dark';
      this.depth = 4;
      this.mode = 'all';
      this.scope = null;
      this.selectedId = null;
      this.selectedEdgeId = null;
      this.filter = { crossOnly: false, type: '', showHierarchy: true, labels: false };
      this.expanded = new Set();
      this.nodes = new Map();
      this.children = new Map();
      this.degree = new Map();
      this.positions = new Map();
      this.layoutCache = new Map();
      this.loading = true;
      this.destroyed = false;
      this.viewNodes = [];
      this.viewEdges = [];
      this.internal = new Map();
      this._queue = Promise.resolve();
      this._styleTimer = null;
      this._refreshing = false;
      this._revision = 0;
      for (const c of this.data.courses) this.nodes.set('course.' + c.id, {
        id: 'course.' + c.id, label: c.label, kind: 'course', course: c.id,
        parent: 'domain.' + c.domain, aliases: [], source_refs: []
      });
      for (const n of this.data.nodes) this.nodes.set(n.id, { ...n });
      for (const n of this.nodes.values()) {
        if (!this.children.has(n.parent)) this.children.set(n.parent, []);
        this.children.get(n.parent).push(n.id);
        this.degree.set(n.id, 0);
      }
      for (const [id, list] of this.children) if (list.length) this.expanded.add(id);
      for (const r of this.data.relations) {
        this.degree.set(r.source, (this.degree.get(r.source) || 0) + 1);
        this.degree.set(r.target, (this.degree.get(r.target) || 0) + 1);
      }
      this.container.style.background = BG[this.theme];
      this.graph = new G6.Graph({
        container: this.container, data: { nodes: [], edges: [] },
        animation: false, autoResize: true, padding: this._padding(), zoomRange: [0.08, 8],
        node: { type: d => d.data.kind === 'module' ? 'diamond' : 'circle' },
        edge: { type: d => d.data.curved ? 'quadratic' : 'line' },
        behaviors: [
          { type: 'drag-canvas', key: 'drag-canvas' },
          { type: 'zoom-canvas', key: 'zoom-canvas', sensitivity: 0.8 },
          { type: 'drag-element', key: 'drag-element' }
        ]
      });
      this._bindEvents();
      this.ready = this._enqueue(() => this._rebuild(true));
    }
    _enqueue(task) {
      const promise = this._queue.catch(() => {}).then(() => this.destroyed ? undefined : task());
      this._queue = promise;
      promise.catch(error => {
        this.loading = false;
        this._emit();
        this.onError(error);
      });
      return promise;
    }
    _padding() {
      const mobile = global.innerWidth <= 760;
      const height = this.container.clientHeight || 800;
      return mobile
        ? [Math.min(120, height * 0.23), 24, Math.min(150, height * 0.27), 24]
        : [Math.min(110, height * 0.23), 50, Math.min(110, height * 0.23), 50];
    }
    async _fitView() {
      this.graph.setOptions({ padding: this._padding() });
      await this.graph.fitView({ when: 'always' }, false);
    }
    _getZoom() {
      // G6's viewport is created by the first render, not by its constructor.
      try { return this.graph.getZoom() || 1; } catch (_) { return 1; }
    }
    _bindEvents() {
      this.graph.on('node:click', e => {
        if (!e.target || !this.nodes.has(e.target.id)) return;
        this.selectedId = e.target.id;
        this.selectedEdgeId = null;
        this._enqueue(async () => { await this._refreshStyles(); this.onNodeSelect(this.getNode(this.selectedId)); this._emit(); });
      });
      this.graph.on('node:dblclick', e => { if (e.target) this.toggle(e.target.id); });
      this.graph.on('edge:click', e => {
        const edge = this.viewEdges.find(item => item.id === e.target.id);
        if (!edge) return;
        this.selectedId = null;
        this.selectedEdgeId = edge.id;
        this._enqueue(async () => { await this._refreshStyles(); this.onEdgeSelect(this._edgeInfo(edge)); this._emit(); });
      });
      this.graph.on('canvas:click', () => this.clearSelection());
      this.graph.on('node:dragend', e => {
        const id = e.target && e.target.id;
        if (!id) return;
        const d = this.graph.getNodeData(id);
        if (d && d.style) {
          const point = { x: d.style.x, y: d.style.y };
          this.positions.set(id, point);
          if (this.currentLayoutKey && this.layoutCache.has(this.currentLayoutKey)) this.layoutCache.get(this.currentLayoutKey).set(id, point);
        }
      });
      this.graph.on('aftertransform', () => {
        this._emit();
        clearTimeout(this._styleTimer);
        this._styleTimer = setTimeout(() => {
          if (!this.loading && !this.destroyed) this._enqueue(() => this._refreshStyles());
        }, 100);
      });
      this.graph.on('node:pointerover', e => {
        const n = e.target && this.nodes.get(e.target.id);
        if (n) this.container.setAttribute('title', n.label + (this.children.has(n.id) ? ' · 双击展开或收起' : ' · 点击查看关系'));
      });
      this.graph.on('node:pointerout', () => this.container.removeAttribute('title'));
    }
    _ancestors(id) {
      const result = [];
      let n = this.nodes.get(id);
      while (n && this.nodes.has(n.parent)) { result.push(n.parent); n = this.nodes.get(n.parent); }
      return result;
    }
    _descendants(id) {
      const result = [];
      const visit = parent => { for (const c of this.children.get(parent) || []) { result.push(c); visit(c); } };
      visit(id);
      return result;
    }
    _moduleOf(id) {
      let n = this.nodes.get(id);
      while (n && n.kind !== 'module' && n.kind !== 'course') n = this.nodes.get(n.parent);
      return n ? n.id : null;
    }
    _makeView() {
      const allowed = this.scope ? new Set(this.scope) : null;
      if (allowed) for (const id of this.scope) for (const p of this._ancestors(id)) allowed.add(p);
      const visible = new Set();
      const walk = id => {
        if (allowed && !allowed.has(id)) return;
        visible.add(id);
        if (this.expanded.has(id)) for (const child of this.children.get(id) || []) walk(child);
      };
      for (const c of this.data.courses) walk('course.' + c.id);
      const representative = id => {
        let n = this.nodes.get(id);
        while (n && !visible.has(n.id)) n = this.nodes.get(n.parent);
        return n && n.id;
      };
      const pairs = new Map();
      this.internal = new Map();
      this.represented = [];
      for (const relation of this.data.relations) {
        if (this.scope && (!this.scope.has(relation.source) || !this.scope.has(relation.target))) continue;
        if (this.filter.crossOnly && !relation.cross_course) continue;
        if (this.filter.type && this.filter.type !== 'all' && relation.type !== this.filter.type) continue;
        const s = representative(relation.source), t = representative(relation.target);
        if (!s || !t) continue;
        this.represented.push(relation);
        if (s === t) {
          if (!this.internal.has(s)) this.internal.set(s, []);
          this.internal.get(s).push(relation);
          continue;
        }
        const key = [s, t].sort().join('|');
        if (!pairs.has(key)) pairs.set(key, { id: 'semantic:' + key, source: s, target: t, kind: 'semantic', relations: [] });
        pairs.get(key).relations.push(relation);
      }
      this.viewNodes = [...visible].map(id => this.nodes.get(id));
      this.viewEdges = [...pairs.values()].map(e => ({
        ...e, aggregated: e.relations.length !== 1 || e.relations[0].source !== e.source || e.relations[0].target !== e.target,
        cross_course: this.nodes.get(e.source).course !== this.nodes.get(e.target).course
      }));
      for (const e of this.viewEdges) e.directed = !e.aggregated && e.relations[0].directed !== false;
      this.semanticGroupCount = this.viewEdges.length;
      if (this.filter.showHierarchy) for (const n of this.viewNodes) {
        if (visible.has(n.parent)) this.viewEdges.push({
          id: 'hierarchy:' + n.id, source: n.parent, target: n.id,
          kind: 'hierarchy', relations: [], aggregated: false, directed: false
        });
      }
      if (this.selectedId && !visible.has(this.selectedId)) this.selectedId = null;
      if (this.selectedEdgeId && !this.viewEdges.some(e => e.id === this.selectedEdgeId)) this.selectedEdgeId = null;
    }
    async _computeLayout() {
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
      const fixedCenters = { dm: [-450, -390], de: [380, -390], co: [560, 200], os: [90, 570], c: [-500, 360], cp: [-80, -10] };
      const centers = new Map(courses.map((c, i) => {
        const a = i / courses.length * Math.PI * 2 - Math.PI / 2;
        return [c.id, full && courses.length === 6 ? fixedCenters[c.id] : courses.length === 1 ? [0, 0] : [Math.cos(a) * multiRadius * 1.15, Math.sin(a) * multiRadius]];
      }));
      const modules = new Map();
      for (const c of courses) modules.set(c.id, this.viewNodes.filter(n => n.kind === 'module' && n.course === c.id));
      const targets = new Map();
      for (const c of courses) {
        const center = centers.get(c.id);
        targets.set('course.' + c.id, center);
        const list = modules.get(c.id);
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
          const parent = targets.get(this._moduleOf(node.id)) || center;
          const angle = hash(node.id + 'a') * Math.PI * 2;
          const radius = Math.sqrt(hash(node.id + 'r')) * (full ? 135 : 85) + 15;
          target = [parent[0] + Math.cos(angle) * radius, parent[1] + Math.sin(angle) * radius];
        }
        return { node, x: target[0], y: target[1], tx: target[0], ty: target[1], vx: 0, vy: 0, course: activeCourse.get(node.course) };
      });
      const indices = new Map(points.map((p, i) => [p.node.id, i]));
      const links = [];
      for (const e of this.viewEdges) {
        if (indices.has(e.source) && indices.has(e.target)) links.push({ a: indices.get(e.source), b: indices.get(e.target), hierarchy: e.kind === 'hierarchy', cross: !!e.cross_course });
      }
      // Hierarchy affects positioning even if the user hides its drawn edges.
      if (!this.filter.showHierarchy) for (const p of points) if (indices.has(p.node.parent)) links.push({ a: indices.get(p.node.parent), b: indices.get(p.node.id), hierarchy: true, cross: false });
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
          const center = centers.get(p.node.course);
          const anchor = p.node.kind === 'module' ? 0.012 : 0.003;
          p.vx += (p.tx - p.x) * anchor * alpha + (center[0] - p.x) * 0.001 * alpha;
          p.vy += (p.ty - p.y) * anchor * alpha + (center[1] - p.y) * 0.001 * alpha;
          p.vx *= 0.72; p.vy *= 0.72;
          p.x += clamp(p.vx, -12, 12); p.y += clamp(p.vy, -12, 12);
        }
        if (step % 30 === 29) await tick();
        if (this.destroyed) return;
      }
      this.positions = new Map(points.map(p => [p.node.id, { x: p.x, y: p.y }]));
      this.layoutCache.set(key, new Map(this.positions));
    }
    _selection() {
      const active = new Set(), edges = new Set();
      if (this.selectedId) {
        active.add(this.selectedId);
        if (['course', 'module'].includes(this.nodes.get(this.selectedId)?.kind)) for (const id of this._descendants(this.selectedId)) active.add(id);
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
    _labelIds(selection, zoom) {
      const visible = new Set();
      const count = this.viewNodes.length;
      const candidates = this.viewNodes.filter(n => {
        if (n.kind === 'course' || n.id === this.selectedId) return true;
        if (selection.selected && selection.active.has(n.id) && count < 100) return true;
        if (this.filter.labels) return true;
        if (n.kind === 'module') return zoom > 0.9 || count < 90;
        return zoom > 1.7 || count < 28 || (zoom > 1.1 && (this.degree.get(n.id) || 0) >= 6);
      });
      candidates.sort((a, b) => {
        const score = n => (n.id === this.selectedId ? 10000 : 0) + (n.kind === 'course' ? 5000 : n.kind === 'module' ? 500 : 0) + (this.degree.get(n.id) || 0);
        return score(b) - score(a);
      });
      const occupied = [];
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
        const box = [p.x - width / 2, top, p.x + width / 2, top + height];
        const collision = occupied.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
        if (selected || !collision) { occupied.push(box); visible.add(n.id); }
      }
      return visible;
    }
    _styles() {
      const zoom = Math.max(this._getZoom(), 0.08);
      const dark = this.theme === 'dark', palette = KnowledgeGraph.palette(this.theme);
      const selection = this._selection();
      const labels = this._labelIds(selection, zoom);
      const nodes = this.viewNodes.map(n => {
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
      const edgeLabelBoxes = [];
      const edges = this.viewEdges.slice().sort((a, b) =>
        (b.id === this.selectedEdgeId) - (a.id === this.selectedEdgeId) || b.relations.length - a.relations.length
      ).map(e => {
        const hierarchy = e.kind === 'hierarchy';
        const active = selection.edges.has(e.id);
        const selected = this.selectedEdgeId === e.id;
        const source = this.nodes.get(e.source), color = palette[source.course];
        const count = e.relations.length;
        const coarse = e.aggregated;
        let opacity = hierarchy ? dark ? 0.16 : 0.18 : e.cross_course ? dark ? 0.38 : 0.35 : dark ? 0.26 : 0.32;
        if (selection.selected) opacity = active ? hierarchy ? 0.4 : 0.92 : 0.045;
        const curved = coarse && this.viewNodes.length <= 12;
        if (curved && !selection.selected) opacity = dark ? 0.65 : 0.7;
        const a = this.positions.get(e.source), b = this.positions.get(e.target);
        const middle = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        let controlPoint;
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
          const x = curved ? (middle[0] + controlPoint[0]) / 2 : middle[0];
          const y = (curved ? (middle[1] + controlPoint[1]) / 2 : middle[1]) - 5 / zoom;
          const halfWidth = (labelText.length * 6.5 + 12) / (2 * zoom), halfHeight = 11 / zoom;
          const box = [x - halfWidth, y - halfHeight, x + halfWidth, y + halfHeight];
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
    async _refreshStyles() {
      if (this.destroyed || !this.viewNodes.length || this._refreshing) return;
      this._refreshing = true;
      try {
        const data = this._styles();
        this.graph.updateNodeData(data.nodes);
        this.graph.updateEdgeData(data.edges);
        await this.graph.draw();
      } finally { this._refreshing = false; }
    }
    async _rebuild(fit = true) {
      this.loading = true; this._emit();
      this._makeView();
      await this._computeLayout();
      if (this.destroyed) return;
      this.graph.setData(this._styles());
      await this.graph.render();
      if (fit && this.viewNodes.length) await this._fitView();
      await this._refreshStyles();
      this.loading = false; this._revision++; this._emit();
    }
    _edgeInfo(e) {
      return { id: e.id, source: e.source, target: e.target, kind: e.kind,
        aggregated: e.aggregated, directed: e.directed, relations: e.relations.slice() };
    }
    _emit() { if (!this.destroyed) this.onChange(this.getState()); }
    getNode(id) {
      const n = this.nodes.get(id); if (!n) return undefined;
      const descendants = this._descendants(id);
      const set = new Set([id, ...descendants]);
      return { ...n, canExpand: !!(this.children.get(id) || []).length,
        expanded: this.expanded.has(id), childCount: (this.children.get(id) || []).length,
        descendantCount: descendants.length,
        internalRelationCount: (this.internal.get(id) || []).length,
        relationCount: this.data.relations.filter(r => set.has(r.source) || set.has(r.target)).length };
    }
    getState() {
      return {
        visibleNodes: this.viewNodes.length, visibleEdges: this.viewEdges.length,
        semanticEdges: this.represented?.length || 0, semanticGroups: this.semanticGroupCount || 0,
        hierarchyEdges: this.viewEdges.filter(e => e.kind === 'hierarchy').length,
        internalGroups: this.internal.size, representedRelations: this.represented?.length || 0,
        zoom: this._getZoom(), depth: this.depth, mode: this.mode,
        selectedId: this.selectedId, selectedEdgeId: this.selectedEdgeId,
        filter: { ...this.filter }, nodeIds: this.viewNodes.map(n => n.id), expandedIds: [...this.expanded],
        totalNodes: this.nodes.size, totalRelations: this.data.relations.length,
        loading: this.loading, theme: this.theme, revision: this._revision,
        renderer: 'AntV G6 5.1.1',
        internalRelationCount: [...this.internal.values()].reduce((sum, a) => sum + a.length, 0)
      };
    }
    setDepth(depth) {
      return this._enqueue(async () => {
        this.depth = [2, 3, 4].includes(+depth) ? +depth : 4;
        this.mode = this.depth === 4 ? 'all' : 'hierarchy'; this.scope = null;
        this.expanded.clear();
        for (const n of this.nodes.values()) if ((this.depth >= 3 && n.kind === 'course') || this.depth === 4) this.expanded.add(n.id);
        this.selectedId = this.selectedEdgeId = null;
        await this._rebuild(true);
      });
    }
    toggle(id) {
      return this._enqueue(async () => {
        if (!this.children.has(id)) return;
        if (this.expanded.has(id)) this.expanded.delete(id); else this.expanded.add(id);
        this.mode = this.scope ? this.mode : 'hierarchy';
        await this._rebuild(true);
        this.onNodeSelect(this.getNode(id));
      });
    }
    focus(id, options = {}) {
      return this._enqueue(async () => {
        if (!this.nodes.has(id)) return;
        if (options.neighbors) {
          const ids = new Set([id]);
          if (['course', 'module'].includes(this.nodes.get(id).kind)) for (const d of this._descendants(id)) ids.add(d);
          const seed = new Set(ids);
          for (const r of this.data.relations) if (seed.has(r.source) || seed.has(r.target)) { ids.add(r.source); ids.add(r.target); }
          this.scope = ids; this.mode = 'neighbors'; this.depth = 4;
          for (const key of this.children.keys()) this.expanded.add(key);
          this.selectedId = id; this.selectedEdgeId = null;
          await this._rebuild(true);
        } else {
          const leavingScope = !!this.scope && !this.scope.has(id);
          if (leavingScope) { this.scope = null; this.mode = 'all'; }
          for (const parent of this._ancestors(id)) this.expanded.add(parent);
          this.selectedId = id; this.selectedEdgeId = null;
          if (leavingScope || !this.viewNodes.some(n => n.id === id)) await this._rebuild(false);
          else await this._refreshStyles();
          const n = this.nodes.get(id);
          const zoom = n.kind === 'course' ? 0.7 : n.kind === 'module' ? 1.1 : 1.65;
          await this.graph.zoomTo(Math.max(this._getZoom(), zoom), false);
          await this.graph.focusElement(id, false);
          await this._refreshStyles();
        }
        this.onNodeSelect(this.getNode(id)); this._emit();
      });
    }
    setScope(ids) {
      return this._enqueue(async () => {
        this.scope = new Set((ids || []).filter(id => this.nodes.has(id)));
        this.mode = 'scope'; this.depth = 4; this.selectedId = this.selectedEdgeId = null;
        for (const id of this.children.keys()) this.expanded.add(id);
        await this._rebuild(true);
      });
    }
    showAll() { return this.setDepth(4); }
    setFilter(filter) {
      return this._enqueue(async () => {
        const prior = { ...this.filter }; Object.assign(this.filter, filter);
        const topology = prior.crossOnly !== this.filter.crossOnly || prior.type !== this.filter.type || prior.showHierarchy !== this.filter.showHierarchy;
        if (topology) await this._rebuild(false); else { await this._refreshStyles(); this._emit(); }
      });
    }
    fit() { return this._enqueue(async () => { await this._fitView(); await this._refreshStyles(); this._emit(); }); }
    zoomBy(factor) { return this._enqueue(async () => { await this.graph.zoomBy(factor, false); await this._refreshStyles(); this._emit(); }); }
    panBy(offset) { return this._enqueue(async () => { await this.graph.translateBy(offset, false); this._emit(); }); }
    clearSelection() { return this._enqueue(async () => { this.selectedId = this.selectedEdgeId = null; await this._refreshStyles(); this._emit(); }); }
    setTheme(theme) { return this._enqueue(async () => { this.theme = theme === 'light' ? 'light' : 'dark'; this.container.style.background = BG[this.theme]; await this._refreshStyles(); this._emit(); }); }
    reset() {
      return this._enqueue(async () => {
        this.scope = null; this.mode = 'all'; this.depth = 4; this.selectedId = this.selectedEdgeId = null;
        this.filter = { crossOnly: false, type: '', showHierarchy: true, labels: false };
        for (const id of this.children.keys()) this.expanded.add(id);
        await this._rebuild(true);
      });
    }
    exportPNG() {
      return this._enqueue(async () => {
        const source = await this.graph.toDataURL({ mode: 'viewport', type: 'image/png' });
        // G6 exports a transparent canvas; preserve the chosen canvas theme.
        return new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d');
            context.fillStyle = BG[this.theme]; context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0); resolve(canvas.toDataURL('image/png'));
          };
          image.onerror = () => reject(new Error('导出图片失败，请重试。'));
          image.src = source;
        });
      });
    }
    destroy() { this.destroyed = true; clearTimeout(this._styleTimer); this.graph.destroy(); }
  }
  global.KnowledgeGraph = KnowledgeGraph;
})(window);
