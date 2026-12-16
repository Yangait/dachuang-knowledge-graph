<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
defineProps<{ loading: boolean; error: string }>()
const emit = defineEmits<{ ready: [HTMLElement]; dispose: []; zoom: [number]; pan: [[number, number]]; fit: [] }>()
const host = ref<HTMLDivElement | null>(null)
onMounted(async () => { await nextTick(); if (host.value) emit('ready', host.value) })
onBeforeUnmount(() => emit('dispose'))
function keydown(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (['+', '=', '-', 'f', 'F', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault()
  if (event.key === '+' || event.key === '=') emit('zoom', 1.25)
  if (event.key === '-') emit('zoom', .8)
  if (event.key.toLowerCase() === 'f') emit('fit')
  const pans: Record<string, [number, number]> = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }
  if (pans[event.key]) emit('pan', pans[event.key])
}
</script>
<template>
  <main class="map relative min-h-0 min-w-0 overflow-hidden" aria-label="知识关系网络">
    <div id="graph" ref="host" class="absolute inset-0 touch-none" tabindex="0" role="application" aria-label="可缩放的知识关系网络。加减键缩放，方向键平移，F 适应画布。也可通过搜索和层级目录查看关系。" @keydown="keydown"/>
    <div v-if="loading || error" class="loading-overlay absolute inset-0 z-10 grid place-items-center" :role="error ? 'alert' : 'status'"><div class="max-w-sm p-6 text-center text-[var(--muted)]"><div v-if="!error" class="spinner mx-auto mb-4"/><p>{{ error ? `图谱未能完成操作：${error}。请刷新页面重试。` : '正在展开二十六门课的知识网络…' }}</p></div></div>
    <slot />
  </main>
</template>
