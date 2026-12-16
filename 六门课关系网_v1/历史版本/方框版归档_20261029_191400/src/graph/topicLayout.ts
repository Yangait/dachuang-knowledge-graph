import type { KnowledgeData, KnowledgeNode, Point, Relation, ViewEdge } from './types'

export interface TopicSection { title: string; nodes: string[] }
export interface TopicPlan { reading: string; sections: TopicSection[] }
const section = (title: string, nodes: string): TopicSection => ({ title, nodes: nodes.split(' ') })

// Presentation metadata only. Every node and relationship still comes from the canonical JSON.
// Section order is a reading order, never an additional causal or prerequisite relationship.
export const topicPlans: Record<string, TopicPlan> = {
  compile_execute: {
    reading: '从左向右读处理阶段；箭头表示标注的知识关系，反向箭头仍保留原意。',
    sections: [
      section('输入与预处理', 'c.translation_unit c.preprocess cp.preprocessing cp.separate_compilation'),
      section('前端分析', 'cp.compiler cp.frontend cp.lexer cp.lexeme cp.token cp.parser cp.ast cp.semantic_analysis'),
      section('表示与代码生成', 'cp.ir cp.backend cp.instruction_select co.isa'),
      section('目标文件与链接', 'cp.assembler cp.object_file cp.object_section cp.static_link cp.symbol_resolution cp.relocation cp.executable'),
      section('装载与地址空间', 'os.loader os.address_space co.virtual_address os.process'),
      section('处理器执行', 'co.cpu co.machine_instruction co.pc co.instruction_cycle co.instruction_decode co.opcode'),
    ],
  },
  logic_hardware: {
    reading: '从数学描述读到电路、运算器，再对照 C 语言中的运算；分区不表示执行先后。',
    sections: [
      section('逻辑与代数', 'dm.boolean_algebra dm.de_morgan dm.logical_equivalence dm.and dm.or dm.not'),
      section('逻辑函数与门', 'de.function de.simplification de.and_gate de.and de.or de.not de.xor'),
      section('加法电路', 'de.sum_bit de.carry_bit de.half_adder de.full_adder de.carry_in de.ripple_adder'),
      section('运算器与数据通路', 'co.adder co.alu co.datapath de.mux'),
      section('C 语言运算', 'c.bitwise c.logical c.short_circuit c.arithmetic'),
    ],
  },
  memory: {
    reading: '按语言对象、存储分配、系统映射、硬件转换和存储介质分层；沿箭头查看具体联系。',
    sections: [
      section('对象与指针', 'c.object c.struct c.alignment c.pointer_arithmetic c.array c.array_decay c.pointer'),
      section('分配与地址空间', 'c.malloc c.allocated c.free os.heap os.address_space co.virtual_address'),
      section('页表与系统保护', 'os.isolation os.page_table_update os.page_table os.pte os.permission_bits os.page_fault os.demand_paging os.tlb'),
      section('硬件地址转换', 'co.mmu co.physical_address co.page_walk co.access_permission co.tlb'),
      section('缓存与存储介质', 'co.cache_memory de.sram co.main_memory de.dram'),
    ],
  },
  calls: {
    reading: '从语言调用语义读到编译约定和机器实现，最后对照系统执行上下文；调用与上下文切换分别保留。',
    sections: [
      section('语言调用语义', 'c.pass_by_value c.parameter c.function_call c.recursion c.return_value'),
      section('编译约定与活动记录', 'cp.pass_value cp.parameter_passing cp.abi cp.calling_convention cp.activation_record cp.call_stack cp.return_address'),
      section('机器调用机制', 'co.abi co.register_file co.jump_link co.return_address co.call_frame co.pc'),
      section('系统执行上下文', 'os.stack os.thread os.process os.context os.context_switch'),
    ],
  },
  concurrency: {
    reading: '按并发问题、同步机制、硬件支撑、调度与死锁分析分组；这些机制不是一条顺序流水线。',
    sections: [
      section('共享状态与互斥边界', 'os.race os.critical_section c.volatile'),
      section('同步机制', 'os.condition_variable os.mutex os.spinlock os.atomic_rmw os.semaphore'),
      section('硬件与权限', 'co.atomic_instruction co.privilege_level os.user_mode de.counter'),
      section('中断与调度', 'os.timer_interrupt os.preemption os.context_switch'),
      section('等待与死锁分析', 'dm.digraph os.resource_graph os.deadlock os.circular_wait dm.cycle'),
    ],
  },
  formal_compiler: {
    reading: '按编译器应用分组；每组保留相关数学结构，跨组连线展示它们怎样共同参与编译。',
    sections: [
      section('集合与自动机构造', 'dm.union cp.regex cp.nfa dm.binary_relation dm.power_set cp.subset cp.dfa'),
      section('等价关系与状态合并', 'dm.equivalence_relation dm.equivalence_class cp.dfa_min'),
      section('递归与语法结构', 'dm.recursive_definition cp.grammar dm.ordered_tree cp.parse_tree cp.ast'),
      section('图与程序表示', 'dm.partial_order dm.dag cp.block_dag cp.cse cp.basic_block dm.digraph cp.cfg_graph'),
      section('数据流与寄存器分配', 'dm.lattice dm.fixed_point cp.dataflow cp.liveness dm.graph_coloring cp.register_allocate'),
    ],
  },
}

export function projectTopic(data: KnowledgeData, ids: Set<string>, filter: { crossOnly: boolean; type: string }) {
  const nodes = data.nodes.filter(node => ids.has(node.id))
  const represented = data.relations.filter(r => ids.has(r.source) && ids.has(r.target)
    && (!filter.crossOnly || r.cross_course) && (!filter.type || filter.type === 'all' || r.type === filter.type))
  // Do not merge opposite directions or different semantic relationships in a topic.
  const edges: ViewEdge[] = represented.map(r => ({ id: `topic:${r.id}`, source: r.source, target: r.target,
    kind: 'semantic', aggregated: false, directed: r.directed, cross_course: r.cross_course, relations: [r] }))
  return { nodes, edges, represented, internal: new Map<string, Relation[]>(), semanticGroupCount: edges.length }
}

export const TOPIC_CARD = { width: 238, height: 82, column: 370, row: 126, top: 114, center: 158 }
export interface TopicRoute { sourcePort: string; targetPort: string; points: [number, number][]; labelRatio: number }
export interface TopicLayout {
  positions: Map<string, Point>
  routes: Map<string, TopicRoute>
  sections: { title: string; count: number; x: number; y: number; width: number; height: number }[]
  isolatedIds: Set<string>
  labels: Map<string, Point>
}

export function layoutTopic(plan: TopicPlan, nodes: KnowledgeNode[], relations: Relation[]): TopicLayout {
  const { width, column, row, top, center } = TOPIC_CARD
  const ids = new Set(nodes.map(n => n.id))
  const positions = new Map<string, Point>()
  const columns = new Map<string, number>()
  const rows = new Map<string, number>()
  const maxRows = Math.max(...plan.sections.map(s => s.nodes.length))
  const height = maxRows * row + 96
  const sections = plan.sections.map((s, c) => {
    s.nodes.forEach((id, r) => {
      if (!ids.has(id)) throw new Error(`专题分组引用了范围外的知识点：${id}`)
      if (positions.has(id)) throw new Error(`专题分组重复知识点：${id}`)
      positions.set(id, { x: c * column + center, y: top + r * row })
      columns.set(id, c); rows.set(id, r)
    })
    return { title: s.title, count: s.nodes.length, x: c * column + column / 2 - 12, y: height / 2,
      width: column - 24, height }
  })
  if (positions.size !== ids.size) throw new Error('专题分组没有覆盖全部知识点')
  const routes = new Map<string, TopicRoute>()
  const corridorUses = new Map<number, number>()
  const sideUses = new Map<string, number>()
  const connected = new Set<string>()
  // Route from semantic endpoints, not the layout's reading direction.
  for (const r of relations) {
    const a = positions.get(r.source), b = positions.get(r.target)
    if (!a || !b) continue
    connected.add(r.source); connected.add(r.target)
    const ca = columns.get(r.source)!, cb = columns.get(r.target)!
    let sourcePort: string, targetPort: string, points: [number, number][], labelRatio = .5
    if (ca === cb) {
      const key = String(ca), used = sideUses.get(key) ?? 0
      sideUses.set(key, used + 1)
      const right = used % 2 === 0
      sourcePort = targetPort = right ? 'right' : 'left'
      const x = right ? ca * column + 310 + (Math.floor(used / 2) % 3) * 12 : ca * column + 20 - (Math.floor(used / 2) % 2) * 12
      points = [[x, a.y], [x, b.y]]
    } else {
      const forward = cb > ca
      sourcePort = forward ? 'right' : 'left'; targetPort = forward ? 'left' : 'right'
      const ax = a.x + (forward ? width / 2 + 24 : -width / 2 - 20)
      const bx = b.x + (forward ? -width / 2 - 20 : width / 2 + 24)
      // All columns share row gaps, so horizontal segments never pass through cards.
      const candidates = Array.from({ length: maxRows + 1 }, (_, i) => i - 1)
      const gap = candidates.sort((u, v) => {
        const cost = (i: number) => Math.abs(i + .5 - rows.get(r.source)!) + Math.abs(i + .5 - rows.get(r.target)!) + (corridorUses.get(i) ?? 0) * 2.8
        return cost(u) - cost(v) || u - v
      })[0]!
      const used = corridorUses.get(gap) ?? 0
      corridorUses.set(gap, used + 1)
      const y = top + (gap + .5) * row + ((used % 3) - 1) * 10
      points = [[ax, a.y], [ax, y], [bx, y], [bx, b.y]]
      const lead = Math.abs(ax - (a.x + (forward ? width / 2 : -width / 2))) + Math.abs(y - a.y)
      const middle = Math.abs(bx - ax)
      const tail = Math.abs(b.y - y) + Math.abs(bx - (b.x + (forward ? -width / 2 : width / 2)))
      labelRatio = (lead + middle * .5) / (lead + middle + tail)
    }
    routes.set(`topic:${r.id}`, { sourcePort, targetPort, points, labelRatio })
  }
  const labels = new Map<string, Point>()
  const occupied: { x: number; y: number; w: number; h: number }[] = []
  const typeLengths: Record<string, number> = { mathematical_basis: 4, runtime_support: 4, same_concept: 4 }
  for (const r of relations.slice().sort((a, b) => (typeLengths[b.type] ?? 2) - (typeLengths[a.type] ?? 2))) {
    const route = routes.get(`topic:${r.id}`)
    if (!route) continue
    const a = positions.get(r.source)!, b = positions.get(r.target)!
    const path: [number, number][] = [[a.x + (route.sourcePort === 'right' ? width / 2 : -width / 2), a.y], ...route.points,
      [b.x + (route.targetPort === 'right' ? width / 2 : -width / 2), b.y]]
    const w = (typeLengths[r.type] ?? 2) * 16 + 12, h = 24
    const candidates: { x: number; y: number; cost: number }[] = []
    for (let i = 1; i < path.length; i++) {
      const start = path[i - 1]!, end = path[i]!, length = Math.abs(end[0] - start[0]) + Math.abs(end[1] - start[1])
      if (length < 26) continue
      const steps = Math.max(2, Math.floor(length / 18))
      for (let step = 1; step < steps; step++) {
        const ratio = step / steps, x = start[0] + (end[0] - start[0]) * ratio, y = start[1] + (end[1] - start[1]) * ratio
        const intersects = (box: { x: number; y: number; w: number; h: number }) => Math.abs(x - box.x) < (w + box.w) / 2 + 6 && Math.abs(y - box.y) < (h + box.h) / 2 + 5
        const cards = [...positions.values()].filter(p => intersects({ ...p, w: width, h: TOPIC_CARD.height })).length
        const overlaps = occupied.filter(intersects).length
        const header = y < 65 ? 1 : 0
        candidates.push({ x, y, cost: cards * 10000 + overlaps * 1000 + header * 10000 + Math.abs(ratio - .5) * 5 + (start[1] === end[1] ? 0 : 2) })
      }
    }
    const chosen = candidates.sort((a, b) => a.cost - b.cost)[0]!
    labels.set(`topic:${r.id}`, { x: chosen.x, y: chosen.y })
    occupied.push({ ...chosen, w, h })
  }
  return { positions, routes, sections, labels, isolatedIds: new Set([...ids].filter(id => !connected.has(id))) }
}
