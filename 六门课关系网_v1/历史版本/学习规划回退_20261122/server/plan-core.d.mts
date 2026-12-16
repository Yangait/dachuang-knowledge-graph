export interface PlanPoint { node_id: string; label: string }
export interface PlanCourse { course_id: string; label: string; reason: string; points: PlanPoint[] }
export interface PlanResult {
  source: 'rule' | 'llm'
  extracted: { node_id: string; label: string; course: string }[]
  courses: PlanCourse[]
  warnings: string[]
  error?: string
}
export function plan(question: string, roleId: string, knownCourses?: string[]): Promise<PlanResult>
export const meta: {
  roles: { id: string; label: string }[]
  courses: { id: string; label: string }[]
  modelConfigured: boolean
}
