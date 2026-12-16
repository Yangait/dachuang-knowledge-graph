/* Native SVG knowledge network. No external dependencies; data is never mutated. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let instance = 0;
  const make = (tag, attrs, text) => {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([key, value]) => el.setAttribute(key, String(value)));
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const textWidth = (s) => Array.from(s).reduce((sum, c) => sum + (/[\x00-\xff]/.test(c) ? 0.57 : 1), 0);
  function wrap(text, max) {
    const lines = []; let line = '';
    for (const char of Array.from(String(text))) {
      if (textWidth(line + char) > max && line) { lines.push(line); line = ''; }
      line += char;
    }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }
  const STYLE = `
    .kg-canvas{background:var(--kg-background,#f5f7fb);font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif;touch-action:none;user-select:none;outline:none}
    .kg-canvas:focus-visible{outline:3px solid var(--kg-focus,#176b9b);outline-offset:-3px}
    .kg-band{fill:var(--kg-band,#eaf0f7);opacity:.65;stroke:var(--kg-border,#d7e1ed);stroke-width:1}
    .kg-band-title{font-size:13px;font-weight:600;fill:var(--kg-muted,#64758c);letter-spacing:.08em}
    .kg-hierarchy{fill:none;stroke:var(--kg-hierarchy,#9cacc0);stroke-width:1.45;stroke-dasharray:5 6;opacity:.7}
    .kg-semantic{fill:none;stroke:var(--kg-edge,#607e9c);stroke-width:1.65;opacity:.48;stroke-linecap:round;stroke-linejoin:round}
    .kg-edge-hit{fill:none;stroke:transparent;stroke-width:14;cursor:pointer;pointer-events:stroke}
    .kg-edge-label{fill:var(--kg-edge-label,#435a76);font-size:12px;font-weight:600;text-anchor:middle;paint-order:stroke;stroke:var(--kg-background,#f5f7fb);stroke-width:5px;stroke-linejoin:round;pointer-events:none}
    .kg-edge-label-bg{fill:var(--kg-node,#fff);stroke:var(--kg-border,#ced9e6);stroke-width:.8;opacity:.96}.kg-label-leader{stroke:var(--kg-edge,#607e9c);stroke-width:.8;opacity:.45}
    .kg-internal-label{fill:var(--kg-edge-label,#435a76);font-size:11px;font-weight:600;text-anchor:middle;pointer-events:none}.kg-internal-badge{cursor:pointer}.kg-internal-badge:focus-visible rect{stroke:var(--kg-focus,#176b9b);stroke-width:2}
    .kg-edge.is-active .kg-semantic{stroke:var(--kg-focus,#176b9b);stroke-width:3;opacity:.96}
    .kg-edge.is-active .kg-edge-label{fill:var(--kg-focus,#176b9b)}
    .kg-edge.is-dim{opacity:.12}.kg-edge:hover .kg-semantic,.kg-edge:focus-visible .kg-semantic{opacity:1;stroke-width:3}
    .kg-edge:focus-visible{outline:none}.kg-edge.is-selected .kg-semantic{stroke:var(--kg-focus,#176b9b);stroke-width:3.5;opacity:1}
    .kg-node{cursor:pointer;outline:none}.kg-node-body{fill:var(--kg-node,#fff);stroke:var(--kg-border,#ced9e6);stroke-width:1.3}
    .kg-node:hover .kg-node-body{stroke:var(--kg-focus,#176b9b);stroke-width:2}
    .kg-node:focus-visible .kg-node-body{stroke:var(--kg-focus,#176b9b);stroke-width:3.5}
    .kg-node.is-selected .kg-node-body{stroke:var(--kg-focus,#176b9b);stroke-width:3;fill:var(--kg-selected,#eaf4fb)}
    .kg-node.is-neighbor .kg-node-body{stroke:var(--kg-focus,#176b9b);stroke-width:1.8}
    .kg-node.is-dim{opacity:.3}.kg-node-title{fill:var(--kg-text,#23364f);font-size:15px;font-weight:500;pointer-events:none}
    .kg-node-root .kg-node-body{fill:var(--kg-root,#183a58);stroke:none}.kg-node-root .kg-node-title{fill:var(--kg-root-text,#fff);font-size:22px;font-weight:700}
    .kg-node-root.is-selected .kg-node-body{fill:var(--kg-root,#183a58);stroke:var(--kg-focus,#176b9b)}.kg-node-root .kg-count{fill:#c5d7e7}
    .kg-node-domain .kg-node-body{fill:var(--kg-domain,#e9eff7);stroke:var(--kg-border,#cad7e6)}.kg-node-domain .kg-node-title{font-size:18px;font-weight:700}
    .kg-node-course .kg-node-title{font-size:20px;font-weight:700}.kg-node-course .kg-node-body{stroke:var(--kg-course-color,#6d839a);stroke-width:2}
    .kg-node-module .kg-node-title{font-size:16px;font-weight:700}.kg-node-module .kg-node-body{fill:var(--kg-module,#f1f5fa)}
    .kg-node-detail .kg-node-title{font-size:14px}.kg-node-detail .kg-node-body{stroke-dasharray:2 2}
    .kg-count{fill:var(--kg-muted,#64758c);font-size:11px;pointer-events:none}.kg-expand-hit{fill:transparent;cursor:pointer}
    .kg-expand-box{fill:var(--kg-background,#f5f7fb);stroke:var(--kg-border,#cad7e6);pointer-events:none}.kg-expand-symbol{fill:var(--kg-text,#23364f);font-size:18px;text-anchor:middle;pointer-events:none}
    .kg-empty{fill:var(--kg-muted,#64758c);font-size:17px;text-anchor:middle}
    @media(prefers-reduced-motion:no-preference){.kg-node-body{transition:fill .12s,stroke .12s}}
  `;

  class KnowledgeGraph {
    constructor({ svg, data, onNodeSelect, onEdgeSelect, onChange }) {
      if (!svg || svg.namespaceURI !== NS) throw new TypeError('KnowledgeGraph requires an SVG element.');
      this.svg = svg; this.data = data || {}; this.callbacks = { onNodeSelect, onEdgeSelect, onChange };
      this.prefix = 'kg' + (++instance); this.nodes = new Map(); this.children = new Map();
      this.courseList = this.data.courses || []; this.domainList = this.data.domains || [];
      this.relations = (this.data.relations || []).filter(r => r.source && r.target);
      this.types = this.data.relation_types || {};
      this._normalize();
      this.depth = 2; this.mode = 'overview'; this.selectedId = null; this.selectedEdge = null;
      this.filter = { crossOnly: false, type: '', showHierarchy: true, labels: false };
      this.open = new Set(); this.scope = null; this.neighborSeed = null;
      this.view = { x: 0, y: 0, k: 1 }; this.positions = new Map(); this.visible = new Set();
      this.edges = []; this.hierarchyEdges = []; this.pointers = new Map(); this.drag = null;
      this._listeners = []; this._suppressClickUntil = 0; this._emitPending = false;
      this.svg.classList.add('kg-canvas'); this.svg.setAttribute('width', '100%'); this.svg.setAttribute('height', '100%');
      this.svg.setAttribute('tabindex', '0'); this.svg.setAttribute('role', 'group');
      this.svg.setAttribute('aria-label', '计算机知识关系网。滚轮或加减号缩放，方向键平移，Home适配全图。节点单击选择，双击或空格展开。');
      this.svg.style.display = 'block';
      this._bind();
      this._size = this._viewport();
      this.observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
        const next = this._viewport();
        this.view.x += (next.width - this._size.width) / 2;
        this.view.y += (next.height - this._size.height) / 2;
        this._size = next; this._transform(); this._emit();
      }) : null;
      if (this.observer) this.observer.observe(this.svg);
      this.setDepth(2);
    }

    _normalize() {
      this.nodes.set('root', { id: 'root', label: this.data.title || '计算机知识关系', kind: 'root', parent: null });
      for (const domain of this.domainList) {
        const id = domain.id.startsWith('domain.') ? domain.id : 'domain.' + domain.id;
        this.nodes.set(id, { ...domain, id, kind: 'domain', parent: 'root' });
      }
      for (const course of this.courseList) {
        const id = course.id.startsWith('course.') ? course.id : 'course.' + course.id;
        const domain = String(course.domain || 'other').replace(/^domain\./, '');
        if (!this.nodes.has('domain.' + domain)) this.nodes.set('domain.' + domain, { id: 'domain.' + domain, label: domain, kind: 'domain', parent: 'root' });
        this.nodes.set(id, { ...course, id, course: course.id.replace(/^course\./, ''), kind: 'course', parent: 'domain.' + domain });
      }
      for (const node of this.data.nodes || []) this.nodes.set(node.id, { ...node });
      for (const node of this.nodes.values()) {
        if (!this.children.has(node.id)) this.children.set(node.id, []);
        if (node.parent && this.nodes.has(node.parent)) {
          if (!this.children.has(node.parent)) this.children.set(node.parent, []);
          this.children.get(node.parent).push(node.id);
        }
      }
      this.adjacency = new Map();
      for (const r of this.relations) {
        if (!this.nodes.has(r.source) || !this.nodes.has(r.target)) continue;
        for (const id of [r.source, r.target]) {
          if (!this.adjacency.has(id)) this.adjacency.set(id, []);
          this.adjacency.get(id).push(r);
        }
      }
      this.descendantCounts = new Map();
      const count = (id, seen = new Set()) => {
        if (seen.has(id)) return 0;
        seen.add(id);
        const total = (this.children.get(id) || []).reduce((sum, child) => sum + 1 + count(child, seen), 0);
        this.descendantCounts.set(id, total); return total;
      };
      count('root');
    }

    getNode(id) { return this.nodes.get(id) || null; }
    _ancestors(id) {
      const result = []; const seen = new Set();
      let node = this.nodes.get(id);
      while (node && !seen.has(node.id)) { result.push(node.id); seen.add(node.id); node = this.nodes.get(node.parent); }
      return result;
    }
    _course(id) {
      const node = this.nodes.get(id); if (!node) return '';
      if (node.course) return node.course;
      const course = this._ancestors(id).find(x => this.nodes.get(x).kind === 'course');
      return course ? course.replace(/^course\./, '') : '';
    }
    _color(id) {
      const course = this.courseList.find(c => c.id.replace(/^course\./, '') === this._course(id));
      return course && /^#[0-9a-f]{3,8}$/i.test(course.color || '') ? course.color : '#6d839a';
    }
    _eligible(r) {
      if (!this.nodes.has(r.source) || !this.nodes.has(r.target)) return false;
      if (this.filter.type && r.type !== this.filter.type) return false;
      return !this.filter.crossOnly || (!!this._course(r.source) && this._course(r.source) !== this._course(r.target));
    }
    _visibleNodes() {
      const visible = new Set();
      if (this.scope) {
        for (const id of this.scope) for (const ancestor of this._ancestors(id)) visible.add(ancestor);
      } else {
        const visit = id => {
          if (visible.has(id) || !this.nodes.has(id)) return;
          visible.add(id);
          if (this.open.has(id)) for (const child of this.children.get(id) || []) visit(child);
        };
        visit('root');
      }
      return visible;
    }
    _representative(id) {
      for (const ancestor of this._ancestors(id)) if (this.visible.has(ancestor)) return ancestor;
      return null;
    }
    _aggregate() {
      const groups = new Map(), projectedPairs = new Set(), prepared = [];
      for (const relation of this.relations) {
        if (!this._eligible(relation)) continue;
        // Scoped views never infer theme membership from hidden descendants.
        if (this.scope && (!this.visible.has(relation.source) || !this.visible.has(relation.target))) continue;
        let source = this.scope ? relation.source : this._representative(relation.source);
        let target = this.scope ? relation.target : this._representative(relation.target);
        if (!source || !target) continue;
        const pair = [source, target].sort().join('\u0000');
        const projected = source !== relation.source || target !== relation.target;
        if (projected) projectedPairs.add(pair);
        prepared.push({ relation, source, target, pair });
      }
      for (const item of prepared) {
        const { relation, pair } = item;
        let { source, target } = item;
        const aggregated = projectedPairs.has(pair), directed = !aggregated && relation.directed !== false;
        // A projected line is an unordered summary, never a new directional claim.
        if (!directed && source > target) [source, target] = [target, source];
        const key = source + '\u0000' + target + '\u0000' + (aggregated ? 'summary' : directed ? 'd' : 'u');
        if (!groups.has(key)) groups.set(key, { key, source, target, kind: 'semantic', directed, aggregated, relations: [] });
        groups.get(key).relations.push(relation);
      }
      return Array.from(groups.values());
    }

    setDepth(depth) {
      this.depth = clamp(Number(depth) || 2, 2, 4); this.mode = this.depth === 2 ? 'overview' : 'hierarchy';
      this.scope = null; this.neighborSeed = null; this.open.clear();
      for (const node of this.nodes.values()) {
        if (node.kind === 'root' || node.kind === 'domain' || (this.depth >= 3 && node.kind === 'course') || this.depth >= 4) this.open.add(node.id);
      }
      this.selectedId = null; this.selectedEdge = null;
      this._render(); this.fit(); return this;
    }
    toggle(id) {
      const node = this.nodes.get(id); const children = this.children.get(id) || [];
      if (!node || !children.length) return this;
      const anchor = this.positions.get(id); const before = anchor && { x: anchor.x * this.view.k + this.view.x, y: anchor.y * this.view.k + this.view.y };
      if (this.scope) {
        const hasVisibleChild = children.some(child => this.visible.has(child));
        if (hasVisibleChild) {
          for (const scoped of Array.from(this.scope)) if (scoped !== id && this._ancestors(scoped).includes(id)) this.scope.delete(scoped);
          this.scope.add(id);
        } else for (const child of children) this.scope.add(child);
        this.mode = 'scope'; this.neighborSeed = null;
      } else { if (this.open.has(id)) this.open.delete(id); else this.open.add(id); this.mode = 'explore'; }
      this._render();
      const after = this.positions.get(id);
      if (before && after) { this.view.x = before.x - after.x * this.view.k; this.view.y = before.y - after.y * this.view.k; this._transform(); this._emit(); }
      return this;
    }
    focus(id, { neighbors = true } = {}) {
      if (!this.nodes.has(id)) return this;
      this.selectedId = id; this.selectedEdge = null;
      if (neighbors) {
        this.scope = new Set([id]); this.neighborSeed = id; this.mode = 'neighbors';
        for (const r of this.adjacency.get(id) || []) if (this._eligible(r)) { this.scope.add(r.source); this.scope.add(r.target); }
        this._render(); this.fit();
      } else {
        this.scope = null; this.neighborSeed = null; this.mode = 'explore';
        for (const ancestor of this._ancestors(id).slice(1)) this.open.add(ancestor);
        this._render(); this._center(id, Math.max(this.view.k, .85));
      }
      this._notifyNode(id); return this;
    }
    setScope(ids) {
      this.scope = new Set((ids || []).filter(id => this.nodes.has(id)));
      this.mode = 'scope'; this.neighborSeed = null; this.selectedId = null; this.selectedEdge = null;
      this._render(); this.fit(); return this;
    }
    showAll() { this.setDepth(4); this.mode = 'all'; this._emit(); return this; }
    setFilter(partial) {
      for (const key of ['crossOnly', 'showHierarchy', 'labels']) if (typeof partial[key] === 'boolean') this.filter[key] = partial[key];
      if (typeof partial.type === 'string') this.filter.type = partial.type === 'all' ? '' : partial.type;
      this.selectedEdge = null; this._render(); return this;
    }
    reset() { this.filter = { crossOnly: false, type: '', showHierarchy: true, labels: false }; return this.setDepth(2); }

    _measure(node, width) {
      const titleSize = node.kind === 'course' ? 20 : node.kind === 'root' ? 22 : node.kind === 'domain' ? 18 : node.kind === 'module' ? 16 : node.kind === 'detail' ? 14 : 15;
      const expandable = (this.children.get(node.id) || []).length > 0;
      const lines = wrap(node.label || node.id, (width - (expandable ? 61 : 30)) / titleSize);
      const height = Math.max(node.kind === 'course' ? 70 : 50, lines.length * (titleSize + 5) + 26 + (expandable ? 14 : 0));
      return { width, height, lines, titleSize };
    }
    _layout() {
      this.positions.clear(); this.bands = [];
      const visibleCourses = this.courseList.map(c => 'course.' + c.id.replace(/^course\./, '')).filter(id => this.visible.has(id));
      const expanded = Array.from(this.visible).some(id => ['module', 'concept', 'detail'].includes(this.nodes.get(id).kind));
      this.isOverviewLayout = !expanded;
      if (!expanded) { this._layoutOverview(); return; }
      if (this.scope) { this._layoutCompact(); return; }
      const slot = expanded ? 390 : 236, cardWidth = expanded ? 304 : 212;
      const maxDepthIndent = 44; const top = 235; let maxY = top + 100;
      visibleCourses.forEach((courseId, index) => {
        const x = index * slot;
        const course = this.nodes.get(courseId); const cm = this._measure(course, cardWidth);
        this.positions.set(courseId, { x, y: top, ...cm });
        let cursor = top + cm.height + 70;
        const place = (id, level) => {
          if (!this.visible.has(id)) return;
          const node = this.nodes.get(id), indent = Math.min(level, 3) * maxDepthIndent;
          const measurement = this._measure(node, cardWidth - indent + 10);
          this.positions.set(id, { x: x + indent, y: cursor, ...measurement });
          cursor += measurement.height + (node.kind === 'module' ? 24 : 16);
          for (const child of this.children.get(id) || []) place(child, level + 1);
          if (node.kind === 'module') cursor += 34;
        };
        for (const child of this.children.get(courseId) || []) place(child, 0);
        maxY = Math.max(maxY, cursor);
        if (expanded) this.bands.push({ id: courseId, x: x - 22, y: top - 22, width: cardWidth + 72, height: Math.max(130, cursor - top + 14) });
      });
      for (const node of this.nodes.values()) {
        if (node.kind !== 'domain' || !this.visible.has(node.id)) continue;
        const childPositions = (this.children.get(node.id) || []).map(id => this.positions.get(id)).filter(Boolean);
        const measurement = this._measure(node, 204);
        const x = childPositions.length ? (childPositions[0].x + childPositions[childPositions.length - 1].x + cardWidth) / 2 - measurement.width / 2 : this.positions.size * 90;
        this.positions.set(node.id, { x, y: 120, ...measurement });
      }
      if (this.visible.has('root')) {
        const domains = Array.from(this.positions.entries()).filter(([id]) => this.nodes.get(id).kind === 'domain').map(([, p]) => p);
        const root = this.nodes.get('root'); const measurement = this._measure(root, 330);
        const center = domains.length ? (Math.min(...domains.map(p => p.x)) + Math.max(...domains.map(p => p.x + p.width))) / 2 : 180;
        this.positions.set('root', { x: center - measurement.width / 2, y: 0, ...measurement });
      }
      // A scope can contain orphaned data; place such records explicitly instead of losing them.
      let orphanY = maxY + 40;
      for (const id of this.visible) if (!this.positions.has(id)) {
        const measurement = this._measure(this.nodes.get(id), cardWidth);
        this.positions.set(id, { x: 0, y: orphanY, ...measurement }); orphanY += measurement.height + 20;
      }
      const points = Array.from(this.positions.values());
      this.bounds = points.length ? { x: Math.min(...points.map(p => p.x)) - 90, y: -40, width: Math.max(...points.map(p => p.x + p.width)) - Math.min(...points.map(p => p.x)) + 180, height: Math.max(...points.map(p => p.y + p.height)) + 160 } : { x: 0, y: 0, width: 640, height: 400 };
    }

    _layoutOverview() {
      const domains = Array.from(this.nodes.values()).filter(n => n.kind === 'domain' && this.visible.has(n.id));
      const slot = 302, courseWidth = 250, domainWidth = 230;
      domains.forEach((domain, index) => {
        const x = index * slot, measurement = this._measure(domain, domainWidth);
        this.positions.set(domain.id, { x: x + 10, y: 116, ...measurement });
        let y = 244;
        for (const id of this.children.get(domain.id) || []) {
          if (!this.visible.has(id)) continue;
          const node = this.nodes.get(id), m = this._measure(node, courseWidth);
          this.positions.set(id, { x, y, ...m }); y += m.height + 52;
        }
        if (y > 244) this.bands.push({ id: domain.id, x: x - 16, y: 219, width: courseWidth + 32, height: y - 219 - 30 });
      });
      if (this.visible.has('root')) {
        const m = this._measure(this.nodes.get('root'), 330);
        this.positions.set('root', { x: (Math.max(1, domains.length) * slot - slot + courseWidth - m.width) / 2, y: 0, ...m });
      }
      const points = Array.from(this.positions.values());
      this.bounds = points.length ? {
        x: Math.min(...points.map(p => p.x)) - 45, y: -24,
        width: Math.max(...points.map(p => p.x + p.width)) - Math.min(...points.map(p => p.x)) + 90,
        height: Math.max(...points.map(p => p.y + p.height)) + 76
      } : { x: 0, y: 0, width: 640, height: 400 };
    }

    _layoutCompact() {
      const courses = this.courseList.map(c => this.nodes.get('course.' + c.id.replace(/^course\./, ''))).filter(n => n && this.visible.has(n.id));
      const blocks = [], moduleWidth = 244, moduleGap = 22;
      for (const course of courses) {
        const modules = (this.children.get(course.id) || []).filter(id => this.visible.has(id));
        const columns = modules.length >= 6 ? 3 : modules.length >= 2 ? 2 : 1;
        const stacks = Array.from({ length: columns }, () => ({ height: 0, width: moduleWidth, items: [] }));
        const moduleBlocks = [];
        for (const id of modules) {
          const groups = [];
          const collect = (child, level, entries) => {
            if (!this.visible.has(child)) return;
            entries.push({ id: child, level });
            for (const next of this.children.get(child) || []) collect(next, level + 1, entries);
          };
          for (const child of this.children.get(id) || []) { const group = []; collect(child, 0, group); if (group.length) groups.push(group); }
          const leaves = groups.reduce((sum, group) => sum + group.length, 0), leafColumns = leaves >= 7 ? 2 : 1;
          const innerWidth = leafColumns * moduleWidth + (leafColumns - 1) * moduleGap;
          const module = this.nodes.get(id), m = this._measure(module, innerWidth);
          const entries = [{ id, x: 0, y: 0, ...m }], leafHeights = Array(leafColumns).fill(m.height + 14);
          for (const group of groups) {
            const column = leafHeights.indexOf(Math.min(...leafHeights));
            for (const child of group) {
              const indent = 13 + Math.min(child.level, 3) * 12, measurement = this._measure(this.nodes.get(child.id), moduleWidth - indent);
              entries.push({ id: child.id, x: column * (moduleWidth + moduleGap) + indent, y: leafHeights[column], ...measurement });
              leafHeights[column] += measurement.height + 9;
            }
          }
          const cursor = Math.max(...leafHeights);
          moduleBlocks.push({ entries, height: cursor + 21, width: innerWidth });
        }
        moduleBlocks.sort((a, b) => b.height - a.height);
        for (const module of moduleBlocks) {
          const stack = stacks.reduce((best, candidate) => candidate.height < best.height ? candidate : best, stacks[0]);
          stack.items.push({ entries: module.entries, y: stack.height }); stack.height += module.height; stack.width = Math.max(stack.width, module.width);
        }
        const width = Math.max(moduleWidth, stacks.reduce((sum, stack) => sum + stack.width, 0) + (columns - 1) * moduleGap);
        const header = this._measure(course, Math.min(282, width));
        const start = header.height + 28;
        const height = start + Math.max(0, ...stacks.map(s => s.height));
        blocks.push({ course, width, height, header, start, stacks });
      }
      const size = this._viewport(), sorted = blocks.slice().sort((a, b) => b.height - a.height || a.course.id.localeCompare(b.course.id));
      let best = null;
      for (let count = 1; count <= Math.min(3, Math.max(1, blocks.length)); count++) {
        const cols = Array.from({ length: count }, () => ({ height: 0, width: 0, blocks: [] }));
        for (const block of sorted) {
          const col = cols.reduce((a, b) => b.height < a.height ? b : a, cols[0]);
          col.blocks.push({ block, y: col.height }); col.height += block.height + 52; col.width = Math.max(col.width, block.width);
        }
        const width = cols.reduce((sum, col) => sum + col.width, 0) + (count - 1) * 60;
        const height = Math.max(0, ...cols.map(col => col.height)) + 196;
        const scale = Math.min((size.width - 80) / (width + 60), (size.height - 80) / (height + 40));
        if (!best || scale > best.scale) best = { cols, width, height, scale };
      }
      const domains = Array.from(this.nodes.values()).filter(n => n.kind === 'domain' && this.visible.has(n.id));
      const fullWidth = Math.max(best ? best.width : 300, domains.length * 242, 350);
      let columnX = (fullWidth - (best ? best.width : 0)) / 2;
      for (const col of best ? best.cols : []) {
        for (const item of col.blocks) {
          const block = item.block, x = columnX + (col.width - block.width) / 2, y = 196 + item.y;
          this.positions.set(block.course.id, { x: x + (block.width - block.header.width) / 2, y, ...block.header });
          let stackX = 0;
          block.stacks.forEach(stack => {
            for (const module of stack.items) for (const entry of module.entries) {
              this.positions.set(entry.id, { ...entry, x: x + stackX + entry.x, y: y + block.start + module.y + entry.y });
            }
            stackX += stack.width + moduleGap;
          });
          this.bands.push({ id: block.course.id, x: x - 16, y: y - 16, width: block.width + 32, height: block.height + 25 });
        }
        columnX += col.width + 60;
      }
      const domainCenter = domain => {
        const children = (this.children.get(domain.id) || []).map(id => this.positions.get(id)).filter(Boolean);
        return children.length ? children.reduce((sum, p) => sum + p.x + p.width / 2, 0) / children.length : 0;
      };
      domains.sort((a, b) => domainCenter(a) - domainCenter(b));
      domains.forEach((domain, index) => {
        const m = this._measure(domain, 220);
        this.positions.set(domain.id, { x: (index + .5) * fullWidth / domains.length - m.width / 2, y: 98, ...m });
      });
      if (this.visible.has('root')) {
        const m = this._measure(this.nodes.get('root'), 330);
        this.positions.set('root', { x: (fullWidth - m.width) / 2, y: 0, ...m });
      }
      let extraY = best ? best.height : 300;
      for (const id of this.visible) if (!this.positions.has(id)) {
        const m = this._measure(this.nodes.get(id), moduleWidth);
        this.positions.set(id, { x: 0, y: extraY, ...m }); extraY += m.height + 12;
      }
      const points = Array.from(this.positions.values());
      this.bounds = { x: -36, y: -24, width: fullWidth + 72, height: Math.max(250, ...points.map(p => p.y + p.height)) + 72 };
    }

    _render() {
      this.visible = this._visibleNodes(); this._layout(); this.edges = this._aggregate();
      this.internalEdges = new Map(this.edges.filter(e => e.aggregated && e.source === e.target).map(e => [e.source, e]));
      this._labelBoxes = [];
      this.hierarchyEdges = [];
      for (const id of this.visible) {
        const parent = this.nodes.get(id).parent;
        if (parent && this.visible.has(parent)) this.hierarchyEdges.push({ source: parent, target: id, kind: 'hierarchy', relations: [] });
      }
      this.svg.replaceChildren();
      const defs = make('defs'); defs.appendChild(make('style', {}, STYLE));
      for (const [name, color] of [['arrow', '#607e9c'], ['active', '#176b9b']]) {
        const marker = make('marker', { id: this.prefix + '-' + name, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse', markerUnits: 'userSpaceOnUse' });
        marker.appendChild(make('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: color })); defs.appendChild(marker);
      }
      this.svg.appendChild(defs); this.viewportGroup = make('g', { class: 'kg-viewport' }); this.svg.appendChild(this.viewportGroup);
      const bands = make('g', { 'aria-hidden': 'true' });
      for (const b of this.bands) bands.appendChild(make('rect', { class: 'kg-band', x: b.x, y: b.y, width: b.width, height: b.height, rx: 22 }));
      this.viewportGroup.appendChild(bands);
      const hierarchyLayer = make('g', { class: 'kg-hierarchy-layer' });
      if (this.filter.showHierarchy) for (const edge of this.hierarchyEdges) this._drawHierarchy(hierarchyLayer, edge);
      this.viewportGroup.appendChild(hierarchyLayer);
      const semanticLayer = make('g', { class: 'kg-semantic-layer' });
      this.edgeElements = new Map();
      this.edges.forEach((edge, index) => { if (!(edge.aggregated && edge.source === edge.target)) this._drawSemantic(semanticLayer, edge, index); });
      this.viewportGroup.appendChild(semanticLayer);
      const nodesLayer = make('g', { class: 'kg-nodes-layer' }); this.nodeElements = new Map();
      // Topological display order gives keyboard users the same course hierarchy as the visual tree.
      const sorted = Array.from(this.positions.keys()).sort((a, b) => {
        const pa = this.positions.get(a), pb = this.positions.get(b);
        const rank = n => ({ root: 0, domain: 1, course: 2 }[n.kind] ?? 3);
        return rank(this.nodes.get(a)) - rank(this.nodes.get(b)) || pa.x - pb.x || pa.y - pb.y;
      });
      for (const id of sorted) this._drawNode(nodesLayer, id);
      this.viewportGroup.appendChild(nodesLayer);
      if (!this.positions.size) this.viewportGroup.appendChild(make('text', { x: 320, y: 200, class: 'kg-empty' }, '这组筛选没有可展示的节点'));
      this._transform(); this._highlight(); this._emit();
    }
    _drawHierarchy(layer, edge) {
      const a = this.positions.get(edge.source), b = this.positions.get(edge.target); if (!a || !b) return;
      const parent = this.nodes.get(edge.source); let path;
      if (parent.kind === 'domain' && this.isOverviewLayout) {
        const ax = a.x + 12, ay = a.y + a.height, rail = Math.min(a.x, b.x) - 24, by = b.y + b.height / 2;
        path = `M${ax},${ay} L${rail},${ay + 15} L${rail},${by} L${b.x},${by}`;
      } else if (['root', 'domain'].includes(parent.kind)) {
        const ax = a.x + a.width / 2, ay = a.y + a.height, bx = b.x + b.width / 2, by = b.y;
        const middle = (ay + by) / 2; path = `M${ax},${ay} C${ax},${middle} ${bx},${middle} ${bx},${by}`;
      } else {
        const ax = a.x + 12, ay = a.y + a.height, bx = b.x, by = b.y + b.height / 2;
        const rail = Math.min(ax - 24, bx - 20); path = `M${ax},${ay} L${rail},${ay + 12} L${rail},${by} L${bx},${by}`;
      }
      const group = make('g', { class: 'kg-hierarchy-edge', role: 'button', tabindex: '-1', 'aria-label': `${this.nodes.get(edge.source).label}包含${this.nodes.get(edge.target).label}，层级归属` });
      group.appendChild(make('title', {}, '层级归属：' + this.nodes.get(edge.source).label + ' → ' + this.nodes.get(edge.target).label));
      group.appendChild(make('path', { class: 'kg-hierarchy', d: path })); group.appendChild(make('path', { class: 'kg-edge-hit', d: path }));
      group.addEventListener('click', event => { event.stopPropagation(); if (this._canClick()) this._notifyEdge(edge); });
      layer.appendChild(group);
    }
    _geometry(edge, index) {
      const a = this.positions.get(edge.source), b = this.positions.get(edge.target);
      if (edge.source === edge.target) {
        const x = a.x + a.width / 2, y = a.y;
        if (y - 72 < this.bounds.y) { const delta = this.bounds.y - (y - 72); this.bounds.y -= delta; this.bounds.height += delta; }
        return { d: `M${x - 22},${y} C${x - 82},${y - 58} ${x + 82},${y - 58} ${x + 22},${y}`, lx: x, ly: y - 44 };
      }
      const ac = a.x + a.width / 2, bc = b.x + b.width / 2;
      if (Math.abs(ac - bc) < 100) {
        const x1 = a.x + a.width, y1 = a.y + a.height / 2, x2 = b.x + b.width, y2 = b.y + b.height / 2;
        const rail = Math.max(x1, x2) + 42 + index % 4 * 13;
        return { d: `M${x1},${y1} C${rail},${y1} ${rail},${y2} ${x2},${y2}`, lx: rail - 2, ly: (y1 + y2) / 2 };
      }
      if (Math.abs(a.y - b.y) < 10 && ['course', 'domain'].includes(this.nodes.get(edge.source).kind)) {
        const x1 = ac, y1 = a.y + a.height, x2 = bc, y2 = b.y + b.height;
        const bend = Math.max(y1, y2) + 58 + Math.abs(ac - bc) * .09 + index % 3 * 19;
        this.bounds.height = Math.max(this.bounds.height, bend + 80);
        return { d: `M${x1},${y1} C${x1},${bend} ${x2},${bend} ${x2},${y2}`, lx: (x1 + x2) / 2, ly: (y1 + 3 * bend) / 4 + (index % 2 ? 9 : -5) };
      }
      const right = bc > ac, x1 = right ? a.x + a.width : a.x, x2 = right ? b.x : b.x + b.width;
      const y1 = a.y + a.height / 2, y2 = b.y + b.height / 2;
      const bend = Math.max(50, Math.abs(x2 - x1) * .45), offset = edge.source < edge.target ? -8 : 8;
      return { d: `M${x1},${y1} C${x1 + (right ? bend : -bend)},${y1 + offset} ${x2 + (right ? -bend : bend)},${y2 + offset} ${x2},${y2}`, lx: (x1 + x2) / 2, ly: (y1 + y2) / 2 + offset - 5 };
    }
    _drawSemantic(layer, edge, index) {
      const geometry = this._geometry(edge, index); const count = edge.relations.length;
      const label = edge.aggregated || count > 1 ? count + ' 条关系' : edge.relations[0].label;
      const aria = edge.aggregated ? `${this.nodes.get(edge.source).label}与${this.nodes.get(edge.target).label}之间汇总${count}条真实关系。此汇总线不表示方向，点击查看原关系方向。` : `${this.nodes.get(edge.source).label}到${this.nodes.get(edge.target).label}，${count}条真实关系。${label}`;
      const group = make('g', { class: 'kg-edge', role: 'button', tabindex: '0', 'aria-label': aria });
      group.appendChild(make('title', {}, aria + '\n' + edge.relations.slice(0, 6).map(r => r.label).join('\n') + (count > 6 ? '\n点击查看全部关系' : '')));
      const path = make('path', { class: 'kg-semantic', d: geometry.d });
      if (edge.directed) path.setAttribute('marker-end', `url(#${this.prefix}-arrow)`);
      group.appendChild(path); group.appendChild(make('path', { class: 'kg-edge-hit', d: geometry.d }));
      const short = textWidth(label) > 22 ? Array.from(label).slice(0, 20).join('') + '…' : label;
      const labelGroup = make('g', { class: 'kg-edge-label-group' });
      const labelPoint = this._placeLabel(geometry.lx, geometry.ly, short, edge.aggregated || count > 1 || this.filter.labels);
      if (Math.hypot(labelPoint.x - geometry.lx, labelPoint.y - geometry.ly) > 16) labelGroup.appendChild(make('line', { class: 'kg-label-leader', x1: geometry.lx, y1: geometry.ly - 4, x2: labelPoint.x, y2: labelPoint.y - 4 }));
      if (edge.aggregated || count > 1) labelGroup.appendChild(make('rect', { class: 'kg-edge-label-bg', x: labelPoint.x - labelPoint.width / 2, y: labelPoint.y - 15, width: labelPoint.width, height: 22, rx: 6 }));
      labelGroup.appendChild(make('text', { class: 'kg-edge-label', x: labelPoint.x, y: labelPoint.y }, short));
      group.appendChild(labelGroup);
      const select = () => { this.selectedId = null; this.selectedEdge = edge.key; this._highlight(); this._notifyEdge(edge); this._emit(); };
      group.addEventListener('click', event => { event.stopPropagation(); if (this._canClick()) select(); });
      group.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); select(); } });
      layer.appendChild(group); this.edgeElements.set(edge.key, { group, path, edge, labelGroup });
    }
    _placeLabel(x, y, label, reserve) {
      const width = Math.max(52, textWidth(label) * 12 + 14), height = 24;
      if (!reserve) return { x, y, width };
      const obstacles = Array.from(this.positions.values()).map(p => ({ x: p.x - 7, y: p.y - 7, width: p.width + 14, height: p.height + 14 })).concat(this._labelBoxes);
      const overlaps = box => obstacles.some(p => box.x < p.x + p.width && box.x + box.width > p.x && box.y < p.y + p.height && box.y + box.height > p.y);
      const candidates = [[0,0],[0,-24],[0,24],[-40,0],[40,0],[-40,-24],[40,24],[0,-48],[0,48],[-70,-24],[70,24],[-70,24],[70,-24],[0,-72],[0,72]];
      // Short vertical gaps can be skipped by a coarse 24px search. Use a smaller
      // deterministic fallback so aggregate count badges never hide under cards.
      for (let offset = 11; offset <= 242; offset += 11) candidates.push([0,-offset],[0,offset],[-28,-offset],[28,offset]);
      const reserveBox = box => {
        this._labelBoxes.push(box);
        const left = Math.min(this.bounds.x, box.x - 8), top = Math.min(this.bounds.y, box.y - 8);
        const right = Math.max(this.bounds.x + this.bounds.width, box.x + box.width + 8);
        const bottom = Math.max(this.bounds.y + this.bounds.height, box.y + box.height + 8);
        this.bounds = { x: left, y: top, width: right - left, height: bottom - top };
      };
      for (const [dx, dy] of candidates) {
        const box = { x: x + dx - width / 2, y: y + dy - 17, width, height };
        if (!overlaps(box)) { reserveBox(box); return { x: x + dx, y: y + dy, width }; }
      }
      reserveBox({ x: x - width / 2, y: y - 17, width, height }); return { x, y, width };
    }
    _expanded(id) { return this.scope ? (this.children.get(id) || []).some(child => this.visible.has(child)) : this.open.has(id); }
    _drawNode(layer, id) {
      const node = this.nodes.get(id), p = this.positions.get(id), expandable = (this.children.get(id) || []).length > 0;
      const expanded = this._expanded(id);
      const group = make('g', { class: 'kg-node kg-node-' + node.kind, transform: `translate(${p.x} ${p.y})`, role: 'button', tabindex: '0', 'data-node-id': id, 'aria-label': `${node.label}，${({ root: '总览', domain: '领域', course: '课程', module: '模块', concept: '知识点', detail: '细节' })[node.kind] || '节点'}${expandable ? '，' + (expanded ? '已展开' : '已折叠') + '，双击或空格切换' : ''}` });
      if (expandable) group.setAttribute('aria-expanded', String(expanded));
      group.appendChild(make('title', {}, node.label + (expandable ? `\n含 ${this.descendantCounts.get(id) || 0} 个下层节点；双击展开或折叠` : '\n单击查看关系，邻域功能可集中查看一跳联系')));
      const body = make('rect', { class: 'kg-node-body', width: p.width, height: p.height, rx: node.kind === 'root' ? 16 : 11 });
      if (node.kind === 'course') group.style.setProperty('--kg-course-color', this._color(id));
      group.appendChild(body);
      if (!['root', 'domain'].includes(node.kind)) group.appendChild(make('rect', { x: 0, y: 12, width: 4, height: Math.max(20, p.height - 24), rx: 2, fill: this._color(id), 'aria-hidden': 'true' }));
      const text = make('text', { class: 'kg-node-title', x: 15, y: 23 + (p.titleSize > 18 ? 4 : 0) });
      p.lines.forEach((line, i) => text.appendChild(make('tspan', { x: 15, dy: i ? p.titleSize + 5 : 0 }, line)));
      group.appendChild(text);
      if (expandable) {
        const count = this.children.get(id).length;
        const internal = this.internalEdges.get(id);
        group.appendChild(make('text', { class: 'kg-count', x: 15, y: p.height - 10 }, internal ? count + ' 个下层节点' : (expanded ? '已展开 · ' : '可展开 · ') + count + ' 项'));
        if (internal) {
          const label = '内部 ' + internal.relations.length + ' 条';
          const badgeWidth = 92, badgeX = p.width - badgeWidth - 45, badgeY = p.height - 26;
          const badge = make('g', { class: 'kg-internal-badge', role: 'button', tabindex: '0', 'aria-label': node.label + '内部包含' + internal.relations.length + '条真实语义关系，点击查看' });
          badge.appendChild(make('title', {}, '折叠节点内部的真实关系小计；不把它们画成课程自我依赖'));
          badge.appendChild(make('rect', { class: 'kg-edge-label-bg', x: badgeX, y: badgeY, width: badgeWidth, height: 21, rx: 6 }));
          badge.appendChild(make('text', { class: 'kg-internal-label', x: badgeX + badgeWidth / 2, y: badgeY + 15 }, label));
          const selectInternal = () => { this.selectedId = null; this.selectedEdge = internal.key; this._highlight(); this._notifyEdge(internal); this._emit(); };
          badge.addEventListener('click', event => { event.stopPropagation(); if (this._canClick()) selectInternal(); });
          badge.addEventListener('dblclick', event => event.stopPropagation());
          badge.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.stopPropagation(); event.preventDefault(); selectInternal(); } });
          group.appendChild(badge); this.edgeElements.set(internal.key, { group: badge, edge: internal, path: null });
        }
        const x = p.width - 35, y = p.height / 2 - 12;
        group.appendChild(make('rect', { class: 'kg-expand-box', x, y, width: 24, height: 24, rx: 6 }));
        group.appendChild(make('text', { class: 'kg-expand-symbol', x: x + 12, y: y + 18 }, expanded ? '−' : '+'));
        const hit = make('rect', { class: 'kg-expand-hit', x: x - 9, y: y - 10, width: 44, height: 44, 'aria-hidden': 'true' });
        hit.addEventListener('click', event => { event.stopPropagation(); if (this._canClick()) this.toggle(id); });
        hit.addEventListener('dblclick', event => event.stopPropagation()); group.appendChild(hit);
      }
      group.addEventListener('click', event => { event.stopPropagation(); if (this._canClick()) this._selectNode(id); });
      group.addEventListener('dblclick', event => { event.preventDefault(); event.stopPropagation(); if (this._canClick()) this.toggle(id); });
      group.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); this._selectNode(id); }
        if (event.key === ' ') { event.preventDefault(); event.stopPropagation(); if (expandable) this.toggle(id); else this._selectNode(id); }
      });
      layer.appendChild(group); this.nodeElements.set(id, group);
    }
    _selectNode(id) { this.selectedId = id; this.selectedEdge = null; this._highlight(); this._notifyNode(id); this._emit(); }
    _notifyNode(id) { if (typeof this.callbacks.onNodeSelect === 'function') this.callbacks.onNodeSelect(this.nodes.get(id)); }
    _notifyEdge(edge) { if (typeof this.callbacks.onEdgeSelect === 'function') this.callbacks.onEdgeSelect({ relations: edge.relations.slice(), source: edge.source, target: edge.target, kind: edge.kind, aggregated: !!edge.aggregated, directed: !!edge.directed }); }
    _highlight() {
      const selected = this.selectedId && this._representative(this.selectedId); const neighbors = new Set(selected ? [selected] : []);
      for (const edge of this.edges) if (edge.source === selected || edge.target === selected) { neighbors.add(edge.source); neighbors.add(edge.target); }
      const contextAncestors = new Set();
      for (const id of neighbors) for (const ancestor of this._ancestors(id)) contextAncestors.add(ancestor);
      for (const [id, group] of this.nodeElements || []) {
        group.classList.toggle('is-selected', id === selected); group.classList.toggle('is-neighbor', id !== selected && neighbors.has(id));
        group.classList.toggle('is-dim', !!selected && !neighbors.has(id) && !contextAncestors.has(id) && !['root', 'domain', 'course'].includes(this.nodes.get(id).kind));
        group.setAttribute('aria-pressed', String(id === selected));
      }
      for (const [key, record] of this.edgeElements || []) {
        const active = record.edge.source === selected || record.edge.target === selected;
        record.group.classList.toggle('is-active', active); record.group.classList.toggle('is-dim', !!selected && !active);
        record.group.classList.toggle('is-selected', this.selectedEdge === key);
        if (record.edge.directed && record.path) record.path.setAttribute('marker-end', `url(#${this.prefix}-${active || this.selectedEdge === key ? 'active' : 'arrow'})`);
        if (record.labelGroup) record.labelGroup.setAttribute('display', record.edge.aggregated || record.edge.relations.length > 1 || this.filter.labels || this.selectedEdge === key ? 'inline' : 'none');
      }
    }

    _viewport() { const r = this.svg.getBoundingClientRect(); return { width: r.width || this.svg.clientWidth || 1000, height: r.height || this.svg.clientHeight || 640 }; }
    _transform() { if (this.viewportGroup) this.viewportGroup.setAttribute('transform', `translate(${this.view.x} ${this.view.y}) scale(${this.view.k})`); }
    fit() {
      const { width, height } = this._viewport(), b = this.bounds;
      this.view.k = clamp(Math.min((width - 48) / b.width, (height - 48) / b.height), .025, 1.1);
      this.view.x = (width - b.width * this.view.k) / 2 - b.x * this.view.k;
      this.view.y = (height - b.height * this.view.k) / 2 - b.y * this.view.k;
      this._transform(); this._emit(); return this;
    }
    _center(id, zoom) {
      const p = this.positions.get(id); if (!p) return;
      const size = this._viewport(); this.view.k = clamp(zoom || this.view.k, .025, 5);
      this.view.x = size.width / 2 - (p.x + p.width / 2) * this.view.k;
      this.view.y = size.height / 2 - (p.y + p.height / 2) * this.view.k;
      this._transform(); this._emit();
    }
    _zoomAt(factor, x, y) {
      const old = this.view.k, next = clamp(old * factor, .025, 5), ratio = next / old;
      this.view.x = x - (x - this.view.x) * ratio; this.view.y = y - (y - this.view.y) * ratio; this.view.k = next;
      this._transform(); this._emit();
    }
    zoomBy(factor) { if (Number.isFinite(factor) && factor > 0) { const v = this._viewport(); this._zoomAt(factor, v.width / 2, v.height / 2); } return this; }
    _canClick() { return Date.now() >= this._suppressClickUntil; }
    _listen(name, handler, options) { this.svg.addEventListener(name, handler, options); this._listeners.push([name, handler, options]); }
    _bind() {
      this._listen('wheel', event => {
        event.preventDefault(); const r = this.svg.getBoundingClientRect();
        this._zoomAt(Math.exp(-clamp(event.deltaY, -250, 250) * .0018), event.clientX - r.left, event.clientY - r.top);
      }, { passive: false });
      this._listen('pointerdown', event => {
        if (event.button !== 0) return;
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, vx: this.view.x, vy: this.view.y, moved: false };
        if (this.pointers.size === 2) this._startPinch();
      });
      this._listen('pointermove', event => {
        if (!this.pointers.has(event.pointerId)) return;
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size === 2 && this.pinch) {
          const [a, b] = Array.from(this.pointers.values()), rect = this.svg.getBoundingClientRect();
          const distance = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2 - rect.left, cy = (a.y + b.y) / 2 - rect.top;
          const next = clamp(this.pinch.k * distance / Math.max(1, this.pinch.distance), .025, 5);
          this.view = { x: cx - this.pinch.wx * next, y: cy - this.pinch.wy * next, k: next };
          this._suppressClickUntil = Date.now() + 300; this._transform(); this._emit(); return;
        }
        if (!this.drag) return;
        const dx = event.clientX - this.drag.x, dy = event.clientY - this.drag.y;
        if (Math.hypot(dx, dy) > 5) this.drag.moved = true;
        if (this.drag.moved) {
          if (!this.svg.hasPointerCapture(event.pointerId)) this.svg.setPointerCapture(event.pointerId);
          this.view.x = this.drag.vx + dx; this.view.y = this.drag.vy + dy;
          this.svg.style.cursor = 'grabbing'; this._transform(); this._emit();
        }
      });
      const finish = event => {
        if (this.drag && this.drag.moved) this._suppressClickUntil = Date.now() + 250;
        this.pointers.delete(event.pointerId); if (this.svg.hasPointerCapture(event.pointerId)) this.svg.releasePointerCapture(event.pointerId);
        this.pinch = null; this.drag = null; this.svg.style.cursor = '';
        if (this.pointers.size === 1) { const [id, p] = Array.from(this.pointers.entries())[0]; this.drag = { id, x: p.x, y: p.y, vx: this.view.x, vy: this.view.y, moved: true }; }
      };
      this._listen('pointerup', finish); this._listen('pointercancel', finish);
      this._listen('pointerleave', event => { if (!this.svg.hasPointerCapture(event.pointerId)) finish(event); });
      this._listen('click', event => {
        if (event.target === this.svg && this._canClick()) { this.selectedId = null; this.selectedEdge = null; this._highlight(); this._emit(); }
      });
      this._listen('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === '+' || event.key === '=') { event.preventDefault(); this.zoomBy(1.2); }
        else if (event.key === '-' || event.key === '_') { event.preventDefault(); this.zoomBy(1 / 1.2); }
        else if (event.key === 'Home' || event.key === '0') { event.preventDefault(); this.fit(); }
        else if (event.key.startsWith('Arrow')) {
          event.preventDefault(); const step = event.shiftKey ? 120 : 45;
          if (event.key === 'ArrowLeft') this.view.x += step;
          if (event.key === 'ArrowRight') this.view.x -= step;
          if (event.key === 'ArrowUp') this.view.y += step;
          if (event.key === 'ArrowDown') this.view.y -= step;
          this._transform(); this._emit();
        } else if (event.key === 'Escape') { this.selectedId = null; this.selectedEdge = null; this._highlight(); this._emit(); }
      });
    }
    _startPinch() {
      const [a, b] = Array.from(this.pointers.values()), r = this.svg.getBoundingClientRect();
      const cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
      this.pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), k: this.view.k, wx: (cx - this.view.x) / this.view.k, wy: (cy - this.view.y) / this.view.k };
    }
    getState() {
      const internalGroups = this.internalEdges ? this.internalEdges.size : 0, drawnSemantic = this.edges.length - internalGroups;
      return { visibleNodes: this.visible.size, visibleEdges: drawnSemantic + (this.filter.showHierarchy ? this.hierarchyEdges.length : 0), semanticEdges: drawnSemantic, semanticGroups: this.edges.length, internalGroups,
        hierarchyEdges: this.filter.showHierarchy ? this.hierarchyEdges.length : 0, representedRelations: this.edges.reduce((sum, e) => sum + e.relations.length, 0),
        zoom: this.view.k, depth: this.depth, mode: this.mode, selectedId: this.selectedId, filter: { ...this.filter },
        nodeIds: Array.from(this.visible), expandedIds: Array.from(this.open), totalNodes: this.nodes.size, totalRelations: this.relations.length };
    }
    _emit() {
      if (this._emitPending) return; this._emitPending = true;
      Promise.resolve().then(() => { this._emitPending = false; if (!this.destroyed && typeof this.callbacks.onChange === 'function') this.callbacks.onChange(this.getState()); });
    }
    exportSVG() {
      const clone = this.svg.cloneNode(true), b = this.bounds, pad = 30;
      clone.setAttribute('xmlns', NS); clone.setAttribute('viewBox', `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
      clone.setAttribute('width', Math.ceil(b.width + pad * 2)); clone.setAttribute('height', Math.ceil(b.height + pad * 2));
      clone.removeAttribute('tabindex'); clone.style.width = ''; clone.style.height = '';
      const group = clone.querySelector('.kg-viewport'); if (group) group.removeAttribute('transform');
      const computed = getComputedStyle(this.svg);
      for (const name of ['background','band','border','muted','hierarchy','edge','edge-label','focus','node','selected','text','root','root-text','domain','module']) {
        const value = computed.getPropertyValue('--kg-' + name).trim(); if (value) clone.style.setProperty('--kg-' + name, value);
      }
      clone.querySelectorAll('[tabindex]').forEach(el => el.removeAttribute('tabindex'));
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
    }
    destroy() {
      this.destroyed = true; if (this.observer) this.observer.disconnect();
      for (const args of this._listeners) this.svg.removeEventListener(...args);
      this._listeners.length = 0; this.pointers.clear();
    }
  }
  window.KnowledgeGraph = KnowledgeGraph;
})();
