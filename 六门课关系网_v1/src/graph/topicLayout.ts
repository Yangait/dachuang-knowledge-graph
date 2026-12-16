import type { KnowledgeNode, Point, TopicSupportBranch } from './types'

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
      section("微机与总线", "micro.cpu_8086 micro.bus_cycle micro.bus"),
    ],
  },
  logic_hardware: {
    reading: '从数学描述读到电路、运算器，再对照 C 语言中的运算；分区不表示执行先后。',
    sections: [
      section('逻辑与代数', 'dm.boolean_algebra dm.de_morgan dm.logical_equivalence dm.and dm.or dm.not'),
      section('逻辑函数与门', 'de.function de.simplification de.and_gate de.and de.or de.not de.xor'),
      section('加法电路', 'de.sum_bit de.carry_bit de.half_adder de.full_adder de.carry_in de.ripple_adder'),
      section('运算器与数据通路', 'co.adder co.alu de.mux'),
      section('C 语言运算', 'c.bitwise c.logical c.short_circuit c.arithmetic'),
      section("器件与处理器实现", "micro.alu de.cmos_inverter"),
    ],
  },
  memory: {
    reading: '按语言对象、存储分配、系统映射、硬件转换和存储介质分层；沿箭头查看具体联系。',
    sections: [
      section('对象与指针', 'c.object c.struct c.alignment c.pointer_arithmetic c.array c.array_decay c.pointer c.lifetime'),
      section('分配与地址空间', 'c.malloc c.allocated c.free os.heap os.address_space co.virtual_address'),
      section('页表与系统保护', 'os.isolation os.page_table_update os.page_table os.pte os.permission_bits os.page_fault os.demand_paging os.tlb'),
      section('硬件地址转换', 'co.mmu co.physical_address co.page_walk co.access_permission'),
      section('缓存与存储介质', 'co.cache_memory de.sram co.main_memory de.dram'),
      section("微机与嵌入式存储", "micro.memory_system emb.cache emb.sram emb.dram"),
    ],
  },
  calls: {
    reading: '从语言调用语义读到编译约定和机器实现，最后对照系统执行上下文；调用与上下文切换分别保留。',
    sections: [
      section('语言调用语义', 'c.pass_by_value c.parameter c.function_call c.recursion c.return_value'),
      section('编译约定与活动记录', 'cp.calling_convention cp.activation_record cp.call_stack cp.return_address'),
      section('机器调用机制', 'co.abi co.register_file co.jump_link co.call_frame co.pc'),
      section('系统执行上下文', 'os.stack os.thread os.process os.context os.context_switch'),
      section("汇编与实时上下文", "asm.call_stack emb.context_switch"),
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
      section("RTOS 同步", "emb.semaphore emb.mutex"),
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
  network_iot: {
    reading: "从协议分层、无线接入到 MQTT/CoAP、边缘协同与物联网安全，展示终端—网络—平台—应用链路。",
    sections: [
      section("协议分层与寻址", "net.tcpip net.encapsulation net.ipv4 net.ip_address net.ipv6 net.tcp net.tcp_connection iot.ipv6"),
      section("接入与无线", "net.ethernet net.cellular net.wireless_link iot.wifi iot.ble iot.lora iot.lorawan iot.nb_iot iot.five_g net.switch net.wireless_net iot.zigbee iot.bluetooth"),
      section("物联网协议", "iot.mqtt iot.mqtt_qos iot.coap iot.modbus_iot emb.mqtt emb.coap emb.lwip emb.tcp_ip iot.publish_subscribe"),
      section("边缘与云", "iot.edge iot.edge_computing iot.cloud iot.cloud_computing iot.fog cloud.edge_computing cloud.cloud_computing cloud.sdn iot.sdn iot.gateway"),
      section("物联网安全", "sec.iot_security iot.iot_security sec.identity_auth iot.authentication sec.access_control iot.access_control iot.privacy net.attack net.security_base"),
    ],
  },
  data_intelligence: {
    reading: "从关系模型、查询与事务，到分布式一致性、数据仓库、机器学习与统计评估，展示数据到决策的路径。",
    sections: [
      section("关系模型与查询", "db.relational_model db.relation db.relation_schema db.relational_algebra db.sql_overview db.join_query db.nested_query db.index db.bplus_index db.query_processing db.transaction db.acid db.db_language db.select_single db.join_algo"),
      section("分布式数据", "ddb.replication ddb.sharding ddb.consistency ddb.cap ddb.transaction ddb.distributed_transaction ddb.query_processing ddb.query_plan db.distributed_query ddb.cloud_db ddb.allocation db.fragmentation db.distributed_txn ddb.global_transaction ddb.cost_model cloud.cloud_database"),
      section("仓库与挖掘", "mining.data_warehouse mining.etl mining.frequent_itemset mining.association_rules mining.classification mining.clustering mining.correlation mining.descriptive_stats mining.apriori mining.itemset mining.decision_tree mining.kmeans"),
      section("机器学习", "ai.machine_learning ai.gradient_descent ai.naive_bayes ai.cnn ai.transformer ai.image_classification prob.bayes_formula prob.bayes_process prob.correlation_coefficient la.matrix la.eigenvalue la.eigenvector ai.supervised ai.backprop mining.naive_bayes ai.mlp la.matrix_multiplication ai.image_representation la.elementary_matrix"),
      section("评估与部署", "prob.hypothesis_testing prob.test_statistic prob.mean_test se.testing_overview se.unit_test se.deployment mining.model_deployment ai.ai_security sec.ai_security se.cicd_pipeline mining.mining_applications"),
    ],
  },
  visual_computing: {
    reading: "从几何变换、光栅化与光线追踪，到图像增强、频域压缩与卷积视觉，展示图形与图像的连续—离散—语义链路。",
    sections: [
      section("几何与变换", "gfx.transform_2d gfx.composite_transform gfx.transform_3d gfx.coordinate_systems gfx.bezier la.matrix la.matrix_multiplication la.eigenvalue calc.parametric_derivative gfx.clipping_2d gfx.parametric_curve la.characteristic_polynomial calc.derivative"),
      section("渲染管线", "gfx.render_pipeline gfx.rasterization_stage gfx.z_buffer gfx.depth_test gfx.texture_mapping gfx.gpu_shader gfx.ray_tracing gfx.ray_intersection gfx.primitive_assembly gfx.hidden_surface gfx.fragment_processing ip.texture"),
      section("图像增强", "ip.digital_image ip.sampling_quantization ip.histogram ip.histogram_equalization ip.spatial_filter ip.mean_filter ip.gaussian_filter ip.sobel_prewitt ip.gray_transform ip.sharpening"),
      section("频域与压缩", "ip.fourier ip.dft ip.dct ip.dct_jpeg ip.orthogonal_transform calc.fourier_series ip.image_compression"),
      section("视觉与学习", "ai.cnn ai.image_classification ai.semantic_segmentation ai.image_representation ip.edge_detection ip.image_segmentation"),
    ],
  },
  hardware_foundations: {
    reading: "从微积分、电磁场，到半导体器件、模拟电路、数字逻辑、8086 微机、汇编与 RTOS，展示物理—器件—系统链路。",
    sections: [
      section("场与微积分", "calc.derivative calc.definite_integral calc.gradient calc.surface_vector phys.electric_field phys.potential phys.gauss_law phys.capacitance phys.velocity phys.work"),
      section("器件与模拟", "analog.semiconductor analog.pn_junction analog.diode analog.bjt analog.fet analog.amplifier analog.opamp analog.comparator analog.carriers analog.diode_curve micro.io_interface analog.fet_biasing analog.differential_amp"),
      section("数字与微机", "de.full_adder de.dff micro.cpu_8086 micro.registers micro.bus micro.memory_system micro.interrupt micro.ppi_8255 micro.timer_8253 de.half_adder de.register micro.bus_cycle micro.address_decoding"),
      section("汇编与嵌入式", "asm.general_registers asm.register_addressing asm.call_stack asm.interrupt_program emb.embedded_system emb.rtos emb.scheduler emb.interrupt asm.register_model asm.addressing_modes asm.subroutine emb.components"),
      section("接口与系统", "micro.adc_0809 micro.dac_0832 emb.io_interface emb.dma analog.rectifier_filter analog.oscillator micro.analog_interface"),
    ],
  },

  math_physics: {
    reading: "从微积分与场、线性代数、概率统计，到振动与波、计算应用，展示数学工具如何支撑物理建模与算法。",
    sections: [
      section("微积分与场", "calc.derivative calc.definite_integral calc.gradient calc.surface_vector phys.electric_field phys.potential phys.gauss_law"),
      section("线性代数", "la.matrix la.linear_map la.eigenvalue la.svd la.vector_space la.matrix_multiplication la.eigenvector la.eigen_decomposition ai.word_embedding"),
      section("概率统计", "prob.bayes_formula prob.hypothesis_testing prob.statistic prob.joint_distribution prob.markov_chain prob.expectation prob.sampling_distribution prob.monte_carlo prob.bivariate_normal prob.hypothesis_steps prob.total_probability prob.variance"),
      section("振动与波", "phys.shm phys.mechanical_wave phys.induction phys.capacitance calc.fourier_series calc.ode phys.wave_interference calc.power_series phys.eddy"),
      section("计算与应用", "phys.work phys.velocity calc.partial_derivative la.matrix_representation ai.gradient_descent calc.directional_derivative"),
    ],
  },
  software_cloud: {
    reading: "从需求、设计、测试到 CI/CD、容器、微服务与云安全，展示软件系统从代码到上线的交付链路。",
    sections: [
      section("需求与设计", "se.requirements_overview se.design_overview se.uml se.modularity se.lifecycle se.software_engineering se.class_diagram db.design_process se.abstraction db.requirements"),
      section("测试与交付", "se.testing_overview se.unit_test se.integration_test se.cicd_pipeline se.deployment"),
      section("云原生", "cloud.cloud_computing cloud.virtualization_tech cloud.container_tech cloud.kubernetes cloud.microservices cloud.serverless cloud.cloud_native cloud.mem_virt cloud.characteristics"),
      section("云数据与运维", "cloud.cloud_storage cloud.object_storage cloud.resource_management cloud.availability db.security_base cloud.overcommit cloud.release_strategy db.access_control"),
      section("云安全", "sec.cloud_security cloud.cloud_security sec.access_control sec.data_security sec.identity_auth sec.data_classification"),
    ],
  },
}


// Only coordinates change: primary stages above, supporting branches nearby below.
export function layoutTopicPoints(plan: TopicPlan, nodes: KnowledgeNode[], allNodes: KnowledgeNode[], branches: TopicSupportBranch[] = []): Map<string, Point> {
  const index = new Map(allNodes.map(n => [n.id, n]))
  const positions = new Map<string, Point>()
  const visible = new Set(nodes.map(n => n.id))
  const stages = new Map(plan.sections.flatMap((s, i) => s.nodes.map(id => [id, i] as const)))
  const columnWidth = 500, rowHeight = 85
  plan.sections.forEach((section, column) => section.nodes.forEach((id, row) => {
    if (visible.has(id)) positions.set(id, { x: column * columnWidth + (row % 2) * 40, y: row * rowHeight })
  }))
  const bottoms = plan.sections.map(s => s.nodes.length * rowHeight + 120)
  let rightY = 0
  for (const branch of branches) {
    const column = stages.get(branch.anchor) ?? 0
    const right = column === plan.sections.length - 1
    const baseX = right ? plan.sections.length * columnWidth + 100 : column * columnWidth
    const baseY = right ? rightY : bottoms[column]!
    branch.node_ids.forEach((id, i) => {
      stages.set(id, column)
      if (visible.has(id) && !positions.has(id)) positions.set(id, { x: baseX + (i % 3 - 1) * 160, y: baseY + Math.floor(i / 3) * 100 })
    })
    const endY = baseY + Math.ceil(branch.node_ids.length / 3) * 100 + 80
    if (right) rightY = endY
    else bottoms[column] = endY
  }
  const moduleOf = (node: KnowledgeNode) => {
    let current = node
    while (current.kind !== 'module' && current.kind !== 'course' && index.has(current.parent)) current = index.get(current.parent)!
    return current.id
  }
  const moduleTop = Math.max(...[...positions.values()].map(p => p.y), 0) + 160
  const modules = nodes.filter(n => n.kind === 'module').map(module => {
    const values = allNodes.filter(n => stages.has(n.id) && moduleOf(n) === module.id).map(n => stages.get(n.id)!)
    return { module, stage: values.length ? values.reduce((a,b) => a+b,0) / values.length : 0 }
  }).sort((a,b) => a.stage-b.stage)
  const gridColumns = plan.sections.length + 1
  modules.forEach(({module}, i) => positions.set(module.id, { x: (i % gridColumns) * columnWidth, y: moduleTop + Math.floor(i / gridColumns) * 90 }))
  const courses = nodes.filter(n => n.kind === 'course')
  courses.forEach((node, i) => positions.set(node.id, { x: i * (plan.sections.length - 1) * columnWidth / Math.max(1, courses.length - 1), y: -180 }))
  nodes.filter(n => !positions.has(n.id)).forEach((node, i) => positions.set(node.id, { x: plan.sections.length * columnWidth, y: i * rowHeight }))
  return positions
}
