<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import BaseButton from './ui/BaseButton.vue'
import SegmentedControl from './ui/SegmentedControl.vue'
import type { Theme } from '../graph/types'

defineProps<{ depth: number; theme: Theme; panelOpen: boolean; ready: boolean; exporting: boolean }>()
const emit = defineEmits<{ depth: [2 | 3 | 4]; theme: []; chat: []; panel: []; help: []; export: [] }>()
const levels = [{ value: 2, label: '课程' }, { value: 3, label: '模块' }, { value: 4, label: '知识点' }] as const
</script>

<template>
  <header class="topbar relative z-20 flex items-center justify-between gap-6 border-b border-[var(--line)] bg-[var(--surface)] px-6">
    <SegmentedControl
      class="depth-switch"
      :options="levels"
      :model-value="depth"
      :disabled="!ready"
      label="图谱展示层级"
      @update:model-value="emit('depth', $event as 2 | 3 | 4)"
    />
    <div class="top-actions flex items-center gap-1.5">
      <BaseButton
        variant="plain" size="icon"
        :aria-label="theme === 'dark' ? '切换到浅色' : '切换到深色'"
        title="切换深浅色"
        @click="emit('theme')"
      ><AppIcon name="sun"/></BaseButton>
      <BaseButton
        class="help-button" variant="plain" size="icon"
        aria-label="使用说明" title="使用说明"
        @click="emit('help')"
      ><AppIcon name="help"/></BaseButton>
      <BaseButton id="chat" variant="plain" size="md" @click="emit('chat')"><span class="chat-text">问答</span></BaseButton>
      <BaseButton id="export" variant="outline" size="md" :disabled="!ready || exporting" @click="emit('export')">
        <AppIcon name="download"/><span class="export-text">{{ exporting ? '导出中' : '导出' }}</span>
      </BaseButton>
      <BaseButton
        id="panel-toggle" variant="outline" size="md"
        :active="panelOpen" :aria-expanded="panelOpen" aria-controls="explorer"
        @click="emit('panel')"
      ><AppIcon name="panel"/><span class="panel-text">探索</span></BaseButton>
    </div>
  </header>
</template>

<style scoped>
@media(max-width:760px){
  .help-button{display:none}
  .export-text,.chat-text{display:none}
  .top-actions :deep(.ui-btn--md){padding:0 9px;font-size:var(--fs-xs)}
}
</style>
