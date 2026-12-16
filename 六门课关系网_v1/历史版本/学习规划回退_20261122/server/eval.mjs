import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { plan } from './plan-core.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const cases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'plan-eval.json'), 'utf8'))
const prereq = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'course-prerequisites.json'), 'utf8'))
const edges = prereq.edges

let pass = 0
const failures = []
for (const item of cases) {
  const result = await plan(item.question, item.role, item.known || [])
  const ids = result.courses?.map(c => c.course_id) || []
  const points = new Set(result.courses?.flatMap(c => c.points.map(p => p.node_id)) || [])
  const problems = []
  if (result.error) problems.push(result.error)
  if (!ids.length) problems.push('无课程')
  if (ids.length > 7) problems.push(`超过 7 门：${ids.length}`)
  for (const expected of item.expect_courses || []) if (!ids.includes(expected)) problems.push(`缺少目标课 ${expected}`)
  for (const expected of item.expect_points || []) if (!points.has(expected)) problems.push(`缺少知识点 ${expected}`)
  const index = new Map(ids.map((id, i) => [id, i]))
  for (const edge of edges) {
    if (index.has(edge.source) && index.has(edge.target) && index.get(edge.source) > index.get(edge.target)) {
      problems.push(`顺序倒置 ${edge.source} -> ${edge.target}`)
    }
  }
  if (problems.length) failures.push({ id: item.id, problems, path: ids })
  else pass++
}
console.log(JSON.stringify({ total: cases.length, pass, fail: failures.length, failures }, null, 2))
process.exit(failures.length ? 1 : 0)
