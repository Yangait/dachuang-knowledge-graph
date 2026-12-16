import type { KnowledgeNode, Point } from './types'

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


// Only coordinates change. Projection, node shapes, edge styles and controls remain original.
export function layoutTopicPoints(plan: TopicPlan, nodes: KnowledgeNode[], allNodes: KnowledgeNode[]): Map<string, Point> {
  const index = new Map(allNodes.map(n => [n.id, n]))
  const stageOf = new Map(plan.sections.flatMap((s, i) => s.nodes.map(id => [id, i] as const)))
  const moduleOf = (node: KnowledgeNode) => {
    let current = node
    while (current.kind !== 'module' && current.kind !== 'course' && index.has(current.parent)) current = index.get(current.parent)!
    return current.id
  }
  const modules = nodes.filter(n => n.kind === 'module')
  const groups = modules.map(module => {
    const members = nodes.filter(n => n.kind !== 'module' && n.kind !== 'course' && moduleOf(n) === module.id)
    const values = members.map(n => stageOf.get(n.id)).filter((v): v is number => v !== undefined)
    return { module, members, stage: values.length ? Math.round(values.reduce((a,b) => a+b,0) / values.length) : 0 }
  })
  const positions = new Map<string, Point>()
  if (plan === topicPlans.compile_execute) {
    // Execution stages take precedence over course/module membership.
    // All topic points are placed, even if a temporary collapse hides some.
    const visible = new Set(nodes.map(n => n.id))
    const columnWidth = 330, rowHeight = 95
    const maxRows = Math.max(...plan.sections.map(s => s.nodes.length))
    plan.sections.forEach((section, column) => section.nodes.forEach((id, row) => {
      if (visible.has(id)) positions.set(id, { x: column * columnWidth + (row % 2) * 40, y: row * rowHeight })
    }))
    // Ancestor hubs remain available, but do not interrupt the process order.
    const occupied = new Map<number, number>()
    groups.forEach(g => {
      const row = occupied.get(g.stage) ?? 0
      occupied.set(g.stage, row + 1)
      positions.set(g.module.id, { x: g.stage * columnWidth, y: maxRows * rowHeight + 100 + row * 80 })
    })
    const courses = nodes.filter(n => n.kind === 'course')
    courses.forEach((node, i) => positions.set(node.id, {
      x: i * (plan.sections.length - 1) * columnWidth / Math.max(1, courses.length - 1), y: -160,
    }))
    nodes.filter(n => !positions.has(n.id)).forEach((node, i) => positions.set(node.id, {
      x: (plan.sections.length + 1) * columnWidth, y: i * rowHeight,
    }))
    return positions
  }
  const columns = plan.sections.map((_, i) => groups.filter(g => g.stage === i))
  const maxRows = Math.max(1, ...columns.map(c => c.length))
  for (const [column, groups] of columns.entries()) {
    groups.forEach((g, row) => {
      const center = { x: column * 400, y: row * 340 + (maxRows - groups.length) * 170 }
      positions.set(g.module.id, center)
      const members = [...g.members].sort((a,b) => (stageOf.get(a.id) ?? 0) - (stageOf.get(b.id) ?? 0) || plan.sections.flatMap(s => s.nodes).indexOf(a.id) - plan.sections.flatMap(s => s.nodes).indexOf(b.id))
      members.forEach((node, i) => {
        const angle = -Math.PI * .8 + i / Math.max(members.length, 1) * Math.PI * 2
        const radius = Math.max(85, Math.min(130, members.length * 18))
        positions.set(node.id, {x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius})
      })
    })
  }
  const courses = nodes.filter(n => n.kind === 'course')
  courses.forEach((node,i) => positions.set(node.id, {x: i * (Math.max(1, columns.length - 1) * 400) / Math.max(1,courses.length-1), y: -250}))
  // Retain all visible nodes, including any future unclassified topic points.
  nodes.filter(n => !positions.has(n.id)).forEach((node,i) => positions.set(node.id,{x:i*180,y:maxRows*340+100}))
  return positions
}
