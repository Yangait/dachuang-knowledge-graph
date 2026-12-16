import { describe, expect, it } from 'vitest'
import { plan, meta } from '../server/plan-core.mjs'

describe('learning plan rule engine', () => {
  it('extracts a pointer query and returns a valid course path', async () => {
    const result = await plan('我会 C 指针，想补内存管理，目标是后端开发', 'backend', ['c'])
    expect(result.error).toBeUndefined()
    expect(result.courses.length).toBeGreaterThan(1)
    expect(result.courses.every(c => meta.courses.some(x => x.id === c.course_id))).toBe(true)
    expect(new Set(result.courses.map(c => c.course_id)).size).toBe(result.courses.length)
    expect(result.courses.some(c => c.course_id === 'os')).toBe(true)
    expect(result.courses.every(c => c.points.length > 0 && c.points.length <= 3)).toBe(true)
  })

  it('keeps every role non-empty and avoids unknown courses', async () => {
    for (const role of meta.roles) {
      const result = await plan('我想系统学习这个方向', role.id, [])
      expect(result.error).toBeUndefined()
      expect(result.courses.length).toBeGreaterThanOrEqual(2)
      expect(result.courses.length).toBeLessThanOrEqual(7)
      expect(result.courses.every(c => meta.courses.some(x => x.id === c.course_id))).toBe(true)
    }
  })

  it('rejects empty and overlong questions', async () => {
    expect((await plan('', 'backend')).error).toBeTruthy()
    expect((await plan('x'.repeat(501), 'backend')).error).toBeTruthy()
  })
})
