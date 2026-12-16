<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { InputInstance } from 'element-plus'
import type { CourseId, KnowledgeNode } from '../../graph/types'
import CourseDot from '../ui/CourseDot.vue'
import { kindLabels } from './indexes'

const props = defineProps<{ nodes: KnowledgeNode[]; courseLabels: Record<CourseId, string> }>()
const emit = defineEmits<{ focus: [id: string] }>()
const input = ref<InputInstance>()
const wrapper = ref<HTMLElement>()
const query = ref('')
const open = ref(false)
const activeIndex = ref(-1)
const results = computed(() => {
  const value = query.value.trim().toLocaleLowerCase()
  if (!value) return []
  return props.nodes.map(node => ({
    node,
    rank: node.label.toLowerCase() === value ? 0
      : node.label.toLowerCase().includes(value) ? 1
      : node.aliases.some(alias => alias.toLowerCase().includes(value)) ? 2
      : node.id.toLowerCase().includes(value) ? 3 : 99,
  })).filter(item => item.rank < 99).sort((a, b) => a.rank - b.rank).slice(0, 18).map(item => item.node)
})
const showResults = computed(() => open.value && !!query.value.trim())
const activeResultId = computed(() => showResults.value && results.value[activeIndex.value] ? `search-option-${activeIndex.value}` : undefined)
watch(query, () => { activeIndex.value = -1; open.value = !!query.value.trim() })

function select(node: KnowledgeNode) {
  open.value = false
  emit('focus', node.id)
}
function keydown(event: Event | KeyboardEvent) {
  if (!(event instanceof KeyboardEvent)) return
  if (event.isComposing || input.value?.isComposing || event.keyCode === 229) return
  if (event.key === 'Escape') { open.value = false; event.stopPropagation(); return }
  if (!query.value.trim()) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    open.value = true
    const count = results.value.length
    if (count) activeIndex.value = activeIndex.value < 0
      ? event.key === 'ArrowDown' ? 0 : count - 1
      : (activeIndex.value + (event.key === 'ArrowDown' ? 1 : count - 1)) % count
    void nextTick(() => wrapper.value?.querySelector<HTMLElement>(`#search-option-${activeIndex.value}`)?.scrollIntoView({ block: 'nearest' }))
  }
  if (event.key === 'Enter') {
    const node = results.value[Math.max(0, activeIndex.value)]
    if (node) { event.preventDefault(); select(node) }
  }
}
function focusout(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !wrapper.value?.contains(event.relatedTarget)) open.value = false
}
function focusSearch() { input.value?.focus(); open.value = !!query.value.trim() }
defineExpose({ focusSearch })
</script>

<template>
  <div ref="wrapper" class="search-wrap relative" @focusout="focusout">
    <label class="sr-only" for="search">搜索知识点或别名</label>
    <ElInput
      id="search" ref="input" v-model="query" type="search" placeholder="搜索知识点或别名"
      autocomplete="off" clearable role="combobox" aria-autocomplete="list"
      aria-controls="search-results" :aria-expanded="showResults" :aria-activedescendant="activeResultId"
      @keydown="keydown" @focus="open = !!query.trim()"
    >
      <template #prefix><svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></template>
      <template #suffix><kbd v-if="!query" class="shortcut">/</kbd></template>
    </ElInput>
    <div v-if="showResults" id="search-results" class="search-results absolute inset-x-0 top-[44px] z-30 max-h-[380px] overflow-y-auto rounded-lg border" role="listbox" aria-label="匹配的知识点">
      <button v-for="(node, index) in results" :id="`search-option-${index}`" :key="node.id"
        type="button" role="option" :aria-selected="index === activeIndex" :data-node="node.id"
        class="search-result" :class="{ 'is-active': index === activeIndex }" @click="select(node)" @mouseenter="activeIndex = index">
        <span class="search-result__label"><CourseDot :course="node.course" />{{ node.label }}</span>
        <span class="search-result__meta">{{ courseLabels[node.course] }} / {{ kindLabels[node.kind] }}</span>
      </button>
      <p v-if="!results.length" class="m-0 px-4 py-4 text-xs leading-6 text-[var(--muted)]">没有找到匹配的知识点。试试简称或别名。</p>
    </div>
  </div>
</template>

<style scoped>
.search-wrap :deep(.el-input__wrapper){min-height:40px;padding:0 11px;background:var(--bg);border-radius:var(--r-md);box-shadow:0 0 0 1px var(--line) inset}
.search-wrap :deep(.el-input__wrapper:hover){box-shadow:0 0 0 1px var(--border) inset}
.search-wrap :deep(.el-input__wrapper.is-focus){box-shadow:0 0 0 1px var(--accent) inset}
.search-wrap :deep(.el-input__inner){font-size:var(--fs-sm)}
.search-wrap :deep(input::-webkit-search-cancel-button){-webkit-appearance:none;appearance:none}
.search-wrap svg{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}
.shortcut{border:1px solid var(--border);border-radius:var(--r-sm);padding:0 4px;font-size:var(--fs-2xs);line-height:16px;color:var(--subtle)}
.search-results{background:var(--surface);border-color:var(--border);box-shadow:var(--shadow-pop);scrollbar-width:thin}
.search-result{display:block;width:100%;padding:10px 12px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.search-result:last-child{border-bottom:0}
.search-result:hover,.search-result.is-active{background:var(--hover)}
.search-result:focus-visible{outline:2px solid var(--focus);outline-offset:-3px}
.search-result__label{display:flex;align-items:center;gap:8px;font-size:var(--fs-sm)}
.search-result__meta{display:block;margin-top:4px;font-size:var(--fs-2xs);color:var(--muted)}
</style>
