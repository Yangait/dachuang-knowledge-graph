import type { EdgeData, NodeData } from '@antv/g6'
import type { KnowledgeData, KnowledgeNode, Theme, ViewEdge } from './types'
import { TOPIC_CARD, type TopicLayout } from './topicLayout'
import { getPalette, BG } from './theme'

function wrapTitle(title: string) {
  const glyphs = [...title], weight = (text: string[]) => text.reduce((sum, c) => sum + (/[^\x00-\x7f]/.test(c) ? 1 : .55), 0)
  const total = weight(glyphs)
  if (total <= 10.8) return title
  const candidates = glyphs.map((_, i) => i).filter(i => i > 0 && i < glyphs.length - 1 && !(/[a-zA-Z0-9]/.test(glyphs[i - 1]!) && /[a-zA-Z0-9]/.test(glyphs[i]!)))
  const split = candidates.sort((a, b) => Math.abs(weight(glyphs.slice(0, a)) - total / 2) - Math.abs(weight(glyphs.slice(0, b)) - total / 2))[0] ?? Math.ceil(glyphs.length / 2)
  return glyphs.slice(0, split).join('') + '\n' + glyphs.slice(split).join('')
}

export function topicStyles(data: KnowledgeData, layout: TopicLayout, nodes: KnowledgeNode[], edges: ViewEdge[], theme: Theme,
  selectedId: string | null, selectedEdgeId: string | null, zoom: number) {
  const dark = theme === 'dark', palette = getPalette(theme)
  const selected = !!selectedId || !!selectedEdgeId
  const activeEdges = new Set(edges.filter(e => selectedId ? e.source === selectedId || e.target === selectedId : e.id === selectedEdgeId).map(e => e.id))
  const activeNodes = new Set(edges.filter(e => activeEdges.has(e.id)).flatMap(e => [e.source, e.target]))
  if (selectedId) activeNodes.add(selectedId)
  const fontFamily = '"Microsoft YaHei", "PingFang SC", sans-serif'
  const bands: NodeData[] = layout.sections.map((s, i) => ({ id: `topic-section:${i}`, data: { kind: 'topic-section' }, style: {
    x: s.x, y: s.y, size: [s.width, s.height], radius: 10,
    fill: dark ? '#171c29' : '#edf2f8', fillOpacity: .7, stroke: dark ? '#293245' : '#d8e0eb', lineWidth: 1,
    label: true, labelText: `${s.title}\n${s.count} 个知识点`, labelPlacement: 'center', labelOffsetY: -s.height / 2 + 30,
    labelFontFamily: fontFamily, labelFontSize: 20, labelLineHeight: 28, labelFontWeight: 500,
    labelFill: dark ? '#d7e3f7' : '#304766', labelBackground: false, labelWordWrap: false,
    pointerEvents: 'none', zIndex: -10, cursor: 'default',
  } }))
  const cards: NodeData[] = nodes.map(n => {
    const color = palette[n.course], isSelected = n.id === selectedId
    const active = !selected || activeNodes.has(n.id)
    const course = data.courses.find(c => c.id === n.course)!.label
    return { id: n.id, data: { kind: 'topic-card', course: n.course }, style: {
      ...layout.positions.get(n.id), size: [TOPIC_CARD.width, TOPIC_CARD.height], radius: 6,
      fill: dark ? '#20283a' : '#ffffff', stroke: isSelected ? dark ? '#ffffff' : '#152f59' : color,
      lineWidth: isSelected ? 3 : 1.5, opacity: active ? 1 : .58,
      label: true, labelText: wrapTitle(n.label), labelPlacement: 'center', labelOffsetY: -9,
      labelFontFamily: fontFamily, labelFontSize: 20, labelLineHeight: 24, labelFontWeight: 500,
      labelFill: dark ? '#f2f5fc' : '#1b2a41', labelWordWrap: true, labelMaxWidth: TOPIC_CARD.width - 20,
      labelMaxLines: 2, labelBackground: false,
      badges: [{ placement: 'bottom', offsetY: -9, text: course, fontFamily, fontSize: 13, fill: color,
        background: false, padding: 0 }],
      ports: [{ key: 'left', placement: 'left' }, { key: 'right', placement: 'right' }],
      halo: isSelected, haloStroke: color, haloLineWidth: 7, haloStrokeOpacity: .15,
      zIndex: isSelected ? 10 : 5, cursor: 'pointer',
    } }
  })
  const links: EdgeData[] = edges.map(e => {
    const route = layout.routes.get(e.id)!
    const active = activeEdges.has(e.id), isSelected = selectedEdgeId === e.id
    const relation = e.relations[0]!
    const color = palette[nodes.find(n => n.id === e.source)!.course]
    return { id: e.id, source: e.source, target: e.target, data: { kind: 'topic-edge' }, style: {
      sourcePort: route.sourcePort, targetPort: route.targetPort, controlPoints: route.points, router: false, radius: 7,
      stroke: isSelected ? dark ? '#ffffff' : '#163d77' : color,
      lineWidth: isSelected ? 3.4 : active ? 2.8 : 1.8, opacity: selected ? active ? 1 : .15 : .72,
      endArrow: e.directed, endArrowSize: 9, endArrowType: 'triangle',
      label: true, labelText: data.relation_types[relation.type] || relation.type,
      labelPlacement: route.labelRatio, labelAutoRotate: false, labelFontFamily: fontFamily,
      labelFontSize: 16, labelFill: dark ? '#dce5f6' : '#3a4c67', labelBackground: true,
      labelTransform: [['translate', layout.labels.get(e.id)!.x, layout.labels.get(e.id)!.y]], labelTextBaseline: 'middle',
      labelBackgroundFill: BG[theme], labelPadding: [2, 4], labelBorderRadius: 3, labelOffsetY: -1,
      zIndex: isSelected ? 4 : active ? 3 : 1, cursor: 'pointer', increasedLineWidthForHitTesting: 8 / Math.max(.5, zoom),
    } }
  })
  return { nodes: [...bands, ...cards], edges: links }
}
