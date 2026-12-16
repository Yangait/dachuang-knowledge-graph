<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { Theme } from '../graph/types'
defineProps<{ depth: number; theme: Theme; panelOpen: boolean; ready: boolean; exporting: boolean }>()
const emit = defineEmits<{ depth: [2 | 3 | 4]; theme: []; panel: []; help: []; export: [] }>()
const levels = [{ value: 2, label: '课程' }, { value: 3, label: '模块' }, { value: 4, label: '知识点' }] as const
</script>
<template>
  <header class="topbar relative z-20 flex items-center gap-6 border-b border-[var(--line)] bg-[var(--surface)] px-6">
    <div class="brand flex shrink-0 items-center gap-3 whitespace-nowrap"><img src="/favicon.svg" alt="" class="h-9 w-9"><span class="text-[23px] font-semibold tracking-[2px]">知络</span><span class="brand-caption mx-1 h-5 border-l border-[var(--border)]"/><span class="brand-caption text-[13px] text-[var(--muted)]">计算机知识关系图谱</span></div>
    <nav class="depth-switch mx-auto flex gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-1" aria-label="图谱展示层级"><button v-for="item in levels" :key="item.value" class="depth-button" :aria-pressed="depth === item.value" :disabled="!ready" @click="emit('depth', item.value)">{{ item.label }}</button></nav>
    <div class="top-actions flex items-center gap-1.5"><button class="icon-button" :aria-label="theme === 'dark' ? '切换到浅色' : '切换到深色'" title="切换深浅色" @click="emit('theme')"><AppIcon name="sun"/></button><button class="icon-button help-button" aria-label="使用说明" @click="emit('help')"><AppIcon name="help"/></button><button id="export" class="action-button" :disabled="!ready || exporting" @click="emit('export')"><AppIcon name="download"/><span class="export-text">{{ exporting ? '导出中' : '导出' }}</span></button><button id="panel-toggle" class="action-button panel-button" :aria-expanded="panelOpen" aria-controls="explorer" @click="emit('panel')"><AppIcon name="panel"/>探索</button></div>
  </header>
</template>
