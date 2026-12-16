<script setup lang="ts">
import { computed, ref } from 'vue'
import { knowledgeData as data } from '../data'
import jobs from '../../data/job-profiles.json'

defineEmits<{ back: [] }>()

interface PlanPoint { node_id: string; label: string }
interface PlanCourse { course_id: string; label: string; reason: string; points: PlanPoint[] }
interface PlanResult { source: 'rule' | 'llm'; extracted: { node_id: string; label: string; course: string }[]; courses: PlanCourse[]; warnings: string[] }

const question = ref('我会 C 指针，想补内存管理，目标是后端开发')
const role = ref(jobs.roles[0].id)
const known = ref<string[]>(['c'])
const loading = ref(false)
const error = ref('')
const result = ref<PlanResult | null>(null)

const roles = jobs.roles
const courses = computed(() => data.courses)
const sourceLabel = computed(() => result.value?.source === 'llm' ? '模型推荐' : '规则推荐')

function toggleKnown(id: string) {
  known.value = known.value.includes(id) ? known.value.filter(x => x !== id) : [...known.value, id]
}

async function submit() {
  if (loading.value) return
  error.value = ''
  result.value = null
  loading.value = true
  try {
    const res = await fetch('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question.value, role: role.value, known_courses: known.value }),
    })
    const body = await res.json()
    if (!res.ok || body.error) throw new Error(body.error || '生成失败')
    result.value = body as PlanResult
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '生成失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

function openNode(id: string) {
  window.location.hash = `#node=${encodeURIComponent(id)}`
}
</script>

<template>
  <div class="plan-page">
    <header class="plan-bar">
      <button class="back" type="button" @click="$emit('back')">← 返回图谱</button>
      <span class="bar-title">学习规划</span>
      <span class="bar-hint">课程路径 · 重点知识点</span>
    </header>

    <main class="plan-main">
      <section class="plan-input" aria-label="规划条件">
        <label class="field">
          <span>你的问题</span>
          <textarea v-model="question" maxlength="500" rows="4" placeholder="例如：我会 C 指针，想补内存管理，目标是后端开发"></textarea>
        </label>

        <label class="field">
          <span>目标岗位</span>
          <select v-model="role">
            <option v-for="item in roles" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>

        <details class="known">
          <summary>已学课程（可选）<small>{{ known.length ? `已选 ${known.length} 门` : '未选' }}</small></summary>
          <div class="course-grid">
            <label v-for="course in courses" :key="course.id" class="course-check">
              <input type="checkbox" :checked="known.includes(course.id)" @change="toggleKnown(course.id)">
              <span>{{ course.label }}</span>
            </label>
          </div>
        </details>

        <div class="actions">
          <button class="primary" type="button" :disabled="loading || !question.trim()" @click="submit">
            {{ loading ? '正在生成…' : '生成课程路径' }}
          </button>
          <span v-if="result" class="source">{{ sourceLabel }}</span>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p class="privacy">问题只在本次请求中使用，不保存。</p>
      </section>

      <section class="plan-result" aria-live="polite">
        <div v-if="!result && !loading" class="empty">
          <p>输入一个问题，得到一条有先修顺序的课程路径。</p>
          <p>路径来自课程先修图；知识点只从已有图谱中选择。</p>
        </div>
        <div v-else-if="loading" class="empty">模型正在整理路径…</div>
        <template v-else-if="result">
          <div class="result-head">
            <div>
              <p class="eyebrow">识别到的知识点</p>
              <div class="chips">
                <button v-for="item in result.extracted" :key="item.node_id" class="chip" type="button" @click="openNode(item.node_id)">{{ item.label }}</button>
                <span v-if="!result.extracted.length" class="muted">未识别到具体知识点，按岗位生成</span>
              </div>
            </div>
            <span class="source">{{ sourceLabel }}</span>
          </div>

          <ol class="path">
            <li v-for="(course, index) in result.courses" :key="course.course_id" class="step">
              <span class="index">{{ String(index + 1).padStart(2, '0') }}</span>
              <div class="step-body">
                <div class="step-title">
                  <strong>{{ course.label }}</strong>
                  <span class="muted">{{ course.points.length }} 个重点</span>
                </div>
                <p class="reason">{{ course.reason }}</p>
                <div class="chips">
                  <button v-for="point in course.points" :key="point.node_id" class="chip point" type="button" @click="openNode(point.node_id)">{{ point.label }}</button>
                </div>
              </div>
            </li>
          </ol>
          <p v-if="result.warnings?.length" class="warning">{{ result.warnings.join('；') }}</p>
        </template>
      </section>
    </main>
  </div>
</template>

<style scoped>
.plan-page{height:100%;overflow:auto;background:var(--bg);color:var(--text)}
.plan-bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:var(--sp-4);min-height:56px;padding:0 var(--sp-6);border-bottom:1px solid var(--line);background:var(--surface)}
.back{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:var(--r-md);padding:7px 12px;font-size:var(--fs-sm)}
.bar-title{font-weight:650;font-size:var(--fs-lg)}
.bar-hint{color:var(--muted);font-size:var(--fs-xs);margin-left:auto}
.plan-main{display:grid;grid-template-columns:minmax(300px,380px) minmax(0,1fr);gap:var(--sp-6);max-width:1180px;margin:0 auto;padding:var(--sp-6)}
.plan-input{display:flex;flex-direction:column;gap:var(--sp-4);align-self:start;padding:var(--sp-5);border:1px solid var(--line);border-radius:var(--r-lg);background:var(--surface);position:sticky;top:72px}
.field{display:flex;flex-direction:column;gap:var(--sp-2);font-size:var(--fs-sm);color:var(--muted)}
textarea,select{width:100%;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-2);color:var(--text);padding:10px 12px;font-size:var(--fs-md);resize:vertical}
textarea{min-height:96px;line-height:var(--lh-normal)}
.known{border-top:1px solid var(--line);padding-top:var(--sp-3)}
.known summary{display:flex;justify-content:space-between;gap:var(--sp-2);cursor:pointer;font-size:var(--fs-sm);color:var(--muted)}
.known small{color:var(--subtle);font-weight:400}
.course-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;max-height:220px;overflow:auto;margin-top:var(--sp-3)}
.course-check{display:flex;align-items:center;gap:6px;font-size:var(--fs-xs);color:var(--muted);white-space:nowrap}
.actions{display:flex;align-items:center;gap:var(--sp-3)}
.primary{border:1px solid var(--accent);background:var(--accent);color:var(--accent-contrast);border-radius:var(--r-md);padding:10px 16px;font-weight:600}
.primary:disabled{opacity:.5}
.source{font-size:var(--fs-xs);color:var(--muted);border:1px solid var(--line);border-radius:var(--r-full);padding:3px 8px}
.privacy,.warning{color:var(--subtle);font-size:var(--fs-xs);margin:0}
.error{color:var(--danger);font-size:var(--fs-sm);margin:0}
.plan-result{min-width:0}
.empty{display:grid;place-content:center;gap:var(--sp-2);min-height:320px;padding:var(--sp-6);border:1px dashed var(--line);border-radius:var(--r-lg);color:var(--muted);text-align:center}
.result-head{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--sp-4);margin-bottom:var(--sp-4)}
.eyebrow{font-size:var(--fs-xs);color:var(--muted);margin:0 0 8px}
.chips{display:flex;flex-wrap:wrap;gap:5px}
.chip{border:1px solid var(--line);background:var(--surface);color:var(--text);border-radius:var(--r-full);padding:3px 9px;font-size:var(--fs-xs)}
.chip.point{border-color:var(--border);background:var(--surface-2)}
.path{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--sp-3)}
.step{display:grid;grid-template-columns:44px minmax(0,1fr);gap:var(--sp-3);padding:var(--sp-4);border:1px solid var(--line);border-radius:var(--r-lg);background:var(--surface)}
.index{font-variant-numeric:tabular-nums;color:var(--accent);font-weight:650;font-size:var(--fs-md)}
.step-title{display:flex;align-items:baseline;justify-content:space-between;gap:var(--sp-3);margin-bottom:4px}
.step-title strong{font-size:var(--fs-lg)}
.reason{margin:0 0 10px;color:var(--muted);font-size:var(--fs-sm)}
.muted{color:var(--muted);font-size:var(--fs-xs)}
@media(max-width:760px){
  .plan-bar{padding:0 var(--sp-4);gap:var(--sp-2)}
  .bar-hint{display:none}
  .plan-main{grid-template-columns:1fr;padding:var(--sp-4)}
  .plan-input{position:static}
  .course-grid{grid-template-columns:1fr}
}
</style>
