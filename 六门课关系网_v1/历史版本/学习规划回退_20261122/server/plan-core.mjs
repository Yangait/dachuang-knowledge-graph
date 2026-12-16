import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.KNOWLEDGE_DATA_DIR || path.resolve(HERE, '..', 'data')
const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'knowledge-graph.json'), 'utf8'))
const prereq = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'course-prerequisites.json'), 'utf8'))
const jobs = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'job-profiles.json'), 'utf8'))

const COURSE = new Map(data.courses.map(c => [c.id, c]))
const NODE = new Map(data.nodes.map(n => [n.id, n]))
const NODES_BY_COURSE = new Map()
const DEGREE = new Map()
for (const n of data.nodes) {
  if (n.kind === 'module') continue
  if (!NODES_BY_COURSE.has(n.course)) NODES_BY_COURSE.set(n.course, [])
  NODES_BY_COURSE.get(n.course).push(n)
}
for (const r of data.relations) {
  DEGREE.set(r.source, (DEGREE.get(r.source) || 0) + 1)
  DEGREE.set(r.target, (DEGREE.get(r.target) || 0) + 1)
}
const PRE = new Map()
for (const edge of prereq.edges) {
  if (!PRE.has(edge.target)) PRE.set(edge.target, [])
  PRE.get(edge.target).push(edge.source)
}
const ROLE = new Map(jobs.roles.map(r => [r.id, r]))
const COURSE_KEYWORDS = {
  dm: ['离散数学', '离散'], de: ['数字电子', '数电'], co: ['计算机组成', '组成原理', '组成'],
  c: ['C 语言', 'C语言', 'C 指针'], cp: ['编译原理', '编译'], os: ['操作系统', '内存管理', '进程', '线程', '中断'],
  ds: ['数据结构'], net: ['计算机网络', '网络', 'TCP', 'IP'], db: ['数据库', 'SQL'], se: ['软件工程'],
  cloud: ['云计算', '云平台', '云端', '云原生'], sec: ['网络安全', '信息安全', '云平台安全', '身份认证', '密码', 'Web 安全'],
  prob: ['概率', '统计'], la: ['线性代数', '线代', '矩阵'], ai: ['人工智能', '机器学习', '深度学习', '神经网络', 'NLP'],
  gfx: ['图形学', '图形'], ip: ['图像处理', '图像'], mining: ['数据挖掘', '数据分析', '挖掘'],
  ddb: ['分布式数据库'], emb: ['嵌入式', 'RTOS', 'FreeRTOS'], iot: ['物联网', 'MQTT'],
  micro: ['微机原理', '微机'], asm: ['汇编'], calc: ['高等数学', '高数', '微积分'],
  phys: ['大学物理', '物理'], analog: ['模拟电子', '模电'],
}
const COURSE_INDEX = new Map()
for (const c of data.courses) {
  for (const term of [c.label, c.id]) {
    const key = norm(term)
    if (key) COURSE_INDEX.set(key, c.id)
  }
}
const NODE_INDEX = []
const GENERIC = new Set(['应用', '方法', '定义', '结构', '关系', '系统', '计算', '表示', '模型', '基础', '问题', '数据', '网络', '程序', '课程', '知识点'])
for (const n of data.nodes) {
  if (n.kind === 'module') continue
  for (const term of [n.label, ...(n.aliases || [])]) {
    const key = norm(term)
    if (key.length < 2 || GENERIC.has(key)) continue
    NODE_INDEX.push({ key, node: n, isLabel: term === n.label })
  }
}

function norm(value) {
  return String(value || '').toLowerCase().replace(/[\s，。！？、；：""''（）()《》〈〉·,.;:!?/\\|+\-—_]+/g, '')
}

function uniq(list) { return [...new Set(list)] }

function lcsLength(a, b) {
  const dp = new Array(b.length + 1).fill(0)
  let best = 0
  for (let i = 1; i <= a.length; i++) {
    let prev = 0
    for (let j = 1; j <= b.length; j++) {
      const cur = dp[j]
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : 0
      if (dp[j] > best) best = dp[j]
      prev = cur
    }
  }
  return best
}

const HINTS = [
  { terms: ['内存管理', '虚拟内存', '页表', '缺页'], nodes: ['os.address_space', 'os.paging', 'os.page_table'] },
  { terms: ['指针'], nodes: ['c.pointer'] },
  { terms: ['进程', '线程'], nodes: ['os.process', 'os.thread'] },
  { terms: ['中断'], nodes: ['os.interrupt', 'micro.interrupt', 'emb.interrupt'] },
  { terms: ['索引'], nodes: ['db.index'] },
  { terms: ['事务'], nodes: ['db.transaction'] },
  { terms: ['神经网络', '深度学习'], nodes: ['ai.mlp', 'ai.cnn'] },
  { terms: ['SQL', '查询'], nodes: ['db.sql_overview', 'db.query_processing'] },
  { terms: ['关联', '频繁'], nodes: ['mining.association_rules', 'mining.frequent_itemset'] },
  { terms: ['统计', '假设'], nodes: ['prob.hypothesis_testing', 'prob.test_statistic'] },
  { terms: ['RTOS', 'FreeRTOS', '同步'], nodes: ['emb.semaphore', 'emb.mutex'] },
  { terms: ['MQTT'], nodes: ['iot.mqtt'] },
  { terms: ['NLP', '自然语言'], nodes: ['ai.nlp'] },
  { terms: ['访问控制', '权限'], nodes: ['sec.access_control'] },
  { terms: ['SQL 注入'], nodes: ['sec.sql_injection'] },
  { terms: ['云安全', '云平台安全'], nodes: ['sec.cloud_security'] },
  { terms: ['卷积'], nodes: ['ai.cnn'] },
  { terms: ['TCP'], nodes: ['net.tcp'] },
  { terms: ['数据分析'], nodes: ['mining.data_mining', 'mining.association_rules'] },
  { terms: ['数据挖掘'], nodes: ['mining.association_rules', 'mining.classification'] },
  { terms: ['网络安全'], nodes: ['sec.access_control', 'sec.identity_auth'] },
]

function extract(question) {
  const q = norm(question)
  const raw = String(question || '').toLowerCase()
  const mentioned = new Set()
  for (const c of data.courses) {
    const label = norm(c.label)
    if (label.length >= 2 && q.includes(label)) mentioned.add(c.id)
    if (c.id.length >= 2 && new RegExp(`(^|[^a-z])${c.id}([^a-z]|$)`).test(raw)) mentioned.add(c.id)
  }
  if (/(^|[^a-z])c([^a-z]|$)/.test(raw)) mentioned.add('c')
  const nodeHits = []
  for (const item of NODE_INDEX) {
    const full = q.includes(item.key)
    const lcs = full ? item.key.length : lcsLength(q, item.key)
    if (lcs < 2) continue
    let score = full
      ? (item.isLabel ? item.key.length * 4 + 6 : item.key.length * 2)
      : lcs * 2
    if (q === item.key) score += 40
    if (mentioned.has(item.node.course)) score += 25
    if (item.node.kind === 'concept') score += 2
    nodeHits.push({ node: item.node, score })
  }
  for (const hint of HINTS) {
    if (!hint.terms.some(t => q.includes(norm(t)))) continue
    for (const id of hint.nodes) {
      const node = NODE.get(id)
      if (node) nodeHits.push({ node, score: 80 })
    }
  }
  const byId = new Map()
  for (const hit of nodeHits) {
    const prev = byId.get(hit.node.id)
    if (!prev || hit.score > prev.score) byId.set(hit.node.id, hit)
  }
  const nodes = [...byId.values()].sort((a, b) => b.score - a.score).slice(0, 4)
  const courses = []
  const detail = []
  for (const [course, keywords] of Object.entries(COURSE_KEYWORDS)) {
    for (const kw of keywords) {
      const key = norm(kw)
      const at = q.indexOf(key)
      if (at >= 0) { courses.push(course); detail.push({ course, at, len: key.length }) }
    }
  }
  const goalMatch = String(question || '').match(/(?:想学|想补|想转|想做|想理解|想了解|想知道|想用|目标(?:是|为)?|打算|准备)([^，。；;]*)/)
  let goalCourse = null
  if (goalMatch) {
    const clause = norm(goalMatch[1])
    const inGoal = detail.map(d => {
      const kw = (COURSE_KEYWORDS[d.course] || []).find(k => clause.includes(norm(k)))
      return kw ? { ...d, len: norm(kw).length } : null
    }).filter(Boolean).sort((a, b) => b.len - a.len || a.at - b.at)
    if (inGoal.length) goalCourse = inGoal[0].course
  }
  return { nodes: nodes.map(x => x.node), courses: uniq(courses), goalCourse }
}

function ancestors(course, seen = new Set()) {
  if (seen.has(course)) return []
  seen.add(course)
  const out = [course]
  for (const p of PRE.get(course) || []) out.push(...ancestors(p, seen))
  return out
}

function topo(courses) {
  const set = new Set(courses)
  const indeg = new Map([...set].map(c => [c, 0]))
  const out = new Map([...set].map(c => [c, []]))
  for (const edge of prereq.edges) {
    if (!set.has(edge.source) || !set.has(edge.target)) continue
    indeg.set(edge.target, (indeg.get(edge.target) || 0) + 1)
    out.get(edge.source).push(edge.target)
  }
  const ready = [...set].filter(c => indeg.get(c) === 0).sort()
  const list = []
  while (ready.length) {
    const c = ready.shift()
    list.push(c)
    for (const next of out.get(c)) {
      indeg.set(next, indeg.get(next) - 1)
      if (indeg.get(next) === 0) ready.push(next)
    }
  }
  return list.length === set.size ? list : [...set]
}

function coursePoints(course, matchedNodeIds) {
  const nodes = NODES_BY_COURSE.get(course) || []
  const matched = new Set(matchedNodeIds)
  return nodes
    .filter(n => n.kind === 'concept' || n.kind === 'detail')
    .sort((a, b) => {
      const am = matched.has(a.id) ? 100 : 0
      const bm = matched.has(b.id) ? 100 : 0
      return bm - am || (DEGREE.get(b.id) || 0) - (DEGREE.get(a.id) || 0)
    })
    .slice(0, 3)
    .map(n => ({ node_id: n.id, label: n.label }))
}

function buildRulePlan(question, roleId, knownCourses = []) {
  const role = ROLE.get(roleId) || jobs.roles[0]
  const known = new Set(knownCourses)
  const found = extract(question)
  const matchedCourses = uniq([...found.nodes.map(n => n.course), ...found.courses])
  const primary = found.goalCourse || found.nodes[0]?.course || matchedCourses[matchedCourses.length - 1] || role.course_ids[0]
  const direct = course => (PRE.get(course) || [])
  // 只取目标课的直接先修，避免把整条硬件/数学链全部塞进短路径
  let path = topo(uniq([...direct(primary), primary]))
  if (path.length < 2) path = [primary]
  for (const course of role.course_ids) {
    if (path.length >= 5) break
    if (path.includes(course)) continue
    const chain = topo(uniq([...direct(course), course]))
    const merged = topo(uniq([...path, ...chain]))
    if (merged.length <= 7) path = merged
  }
  path = path.filter(c => !known.has(c))
  if (!path.length) path = [role.course_ids[0]]
  const matchedNodeIds = found.nodes.map(n => n.id)
  const courses = path.map(course => {
    const label = COURSE.get(course)?.label || course
    const isPrimary = course === primary
    const isRole = role.course_ids.includes(course)
    return {
      course_id: course,
      label,
      reason: isPrimary
        ? `与问题中的「${found.nodes[0]?.label || label}」直接相关`
        : isRole ? `目标岗位「${role.label}」需要这门课` : `为「${COURSE.get(primary)?.label || primary}」补齐底层先修`,
      points: coursePoints(course, matchedNodeIds),
    }
  })
  return {
    source: 'rule',
    extracted: found.nodes.map(n => ({ node_id: n.id, label: n.label, course: n.course })),
    courses,
    warnings: [],
  }
}

async function modelPlan(question, role, rule) {
  const key = process.env.LLM_API_KEY
  if (!key) return null
  const base = (process.env.LLM_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '')
  const model = process.env.LLM_MODEL || 'deepseek-chat'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)
  try {
    const candidate = rule.courses.map(c => ({
      course_id: c.course_id,
      label: c.label,
      points: c.points.map(p => ({ id: p.node_id, label: p.label })),
    }))
    const prompt = [
      '你是学习路径编辑，只能从候选课程和候选知识点中选择。',
      '不要新增课程或知识点，不要改变课程顺序。',
      '为每门课写一句不超过 60 字的推荐理由，并从该课候选中选 2-3 个知识点。',
      '只输出 JSON：{"courses":[{"course_id":"...","reason":"...","points":["..."]}],"warnings":[]}',
      `岗位：${role.label}`,
      `问题：${question}`,
      `候选：${JSON.stringify(candidate)}`,
    ].join('\n')
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: '只输出 JSON。' }, { role: 'user', content: prompt }],
      }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const json = await res.json()
    const text = json.choices?.[0]?.message?.content
    const parsed = JSON.parse(String(text).replace(/^```json\s*|```$/g, ''))
    if (!Array.isArray(parsed.courses)) return null
    const byId = new Map(rule.courses.map(c => [c.course_id, c]))
    const courses = rule.courses.map(course => {
      const got = parsed.courses.find(c => c.course_id === course.course_id)
      if (!got) return course
      const allowed = new Set(course.points.map(p => p.node_id))
      const points = (Array.isArray(got.points) ? got.points : []).filter(id => allowed.has(id)).slice(0, 3)
      return {
        ...course,
        reason: typeof got.reason === 'string' && got.reason.trim() ? got.reason.trim().slice(0, 80) : course.reason,
        points: points.length ? course.points.filter(p => points.includes(p.node_id)) : course.points,
      }
    })
    if (!courses.some(c => c.course_id === rule.courses[0].course_id)) return null
    return { ...rule, source: 'llm', courses, warnings: [] }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function plan(question, roleId, knownCourses = []) {
  const text = String(question || '').trim()
  if (!text) return { error: '请输入问题' }
  if (text.length > 500) return { error: '问题不能超过 500 字' }
  const role = ROLE.get(roleId) || jobs.roles[0]
  const rule = buildRulePlan(text, role.id, knownCourses)
  const enhanced = await modelPlan(text, role, rule)
  return enhanced || rule
}

export function debugInfo(question) { const f = extract(question); return { goal: f.goalCourse, courses: f.courses, nodes: f.nodes.map(n => [n.id, n.course, n.label]) } }

export const meta = {
  roles: jobs.roles.map(r => ({ id: r.id, label: r.label })),
  courses: data.courses.map(c => ({ id: c.id, label: c.label })),
  modelConfigured: Boolean(process.env.LLM_API_KEY),
}
