<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineEmits<{ back: [] }>()

interface Message { role: 'user' | 'assistant'; content: string }
const STORAGE = 'zhiluo-chat-v1'
const messages = ref<Message[]>([])
const draft = ref('')
const model = ref<'fast' | 'strong'>('fast')
const busy = ref(false)
const error = ref('')
const log = ref<HTMLElement | null>(null)
let controller: AbortController | null = null

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) || 'null')
    if (saved && Array.isArray(saved.messages)) {
      messages.value = saved.messages.filter((m: Message) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-40)
      model.value = saved.model === 'strong' ? 'strong' : 'fast'
    }
  } catch { /* ignore invalid local history */ }
}
function persist() {
  try { localStorage.setItem(STORAGE, JSON.stringify({ messages: messages.value.slice(-40), model: model.value })) } catch { /* ignore quota */ }
}
function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
function renderMarkdown(value: string) {
  const blocks: string[] = []
  let text = escapeHtml(value)
  text = text.replace(/```([\w+-]*)\n([\s\S]*?)```/g, (_, language: string, code: string) => {
    const i = blocks.push(`<pre><code${language ? ` data-lang="${language}"` : ''}>${code.replace(/\n$/, '')}</code></pre>`) - 1
    return `\u0000${i}\u0000`
  })
  text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  const html = text.split(/\n{2,}/).map(part => `<p>${part.replace(/\n/g, '<br>')}</p>`).join('')
  return html.replace(/\u0000(\d+)\u0000/g, (_, i: string) => blocks[Number(i)] || '')
}
async function scrollDown() { await nextTick(); if (log.value) log.value.scrollTop = log.value.scrollHeight }
function stop() { controller?.abort(); controller = null; busy.value = false }
function clearChat() {
  stop()
  messages.value = []
  error.value = ''
  localStorage.removeItem(STORAGE)
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); void send() }
}
async function send() {
  const text = draft.value.trim()
  if (!text || busy.value) return
  draft.value = ''
  error.value = ''
  messages.value.push({ role: 'user', content: text })
  const assistant: Message = { role: 'assistant', content: '' }
  messages.value.push(assistant)
  busy.value = true
  await scrollDown()
  controller = new AbortController()
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model.value, messages: messages.value.slice(0, -1) }),
      signal: controller.signal,
    })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body.error || '模型暂时不可用')
    }
    if (!res.body) throw new Error('浏览器不支持流式响应')
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const parts = buffer.split('\n\n')
      buffer = parts.pop() || ''
      for (const part of parts) {
        const line = part.split('\n').find(x => x.startsWith('data:'))
        if (!line) continue
        const data = line.slice(5).trim()
        if (!data) continue
        const event = JSON.parse(data)
        if (event.type === 'delta' && typeof event.content === 'string') {
          assistant.content += event.content
          await scrollDown()
        }
        if (event.type === 'error') throw new Error(event.message || '生成中断')
        if (event.type === 'done') break
      }
    }
    if (!assistant.content) assistant.content = '（没有返回内容）'
  } catch (cause) {
    if ((cause as Error).name === 'AbortError') {
      if (!assistant.content) assistant.content = '已停止生成。'
    } else {
      error.value = cause instanceof Error ? cause.message : '生成失败'
      if (!assistant.content) messages.value = messages.value.filter(m => m !== assistant)
    }
  } finally {
    controller = null
    busy.value = false
    await scrollDown()
  }
}
onMounted(() => { load(); void scrollDown() })
onBeforeUnmount(stop)
watch([messages, model], persist, { deep: true })
</script>

<template>
  <div class="chat-page">
    <header class="chat-bar">
      <button class="back" type="button" @click="$emit('back')">← 返回图谱</button>
      <span class="bar-title">问答</span>
    </header>

    <main class="chat-main">
      <div ref="log" class="chat-log" aria-live="polite">
        <div v-for="(message, index) in messages" :key="index" class="message" :class="message.role">
          <div class="role">{{ message.role === 'user' ? '你' : '助手' }}</div>
          <div class="bubble">
            <div v-if="message.role === 'assistant' && !message.content && busy && index === messages.length - 1" class="typing"><i/><i/><i/></div>
            <div v-else-if="message.role === 'assistant'" class="markdown" v-html="renderMarkdown(message.content)"/>
            <div v-else class="plain">{{ message.content }}</div>
          </div>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </div>

      <div class="composer">
        <textarea v-model="draft" rows="2" maxlength="8000" placeholder="输入问题，Enter 发送，Shift+Enter 换行" @keydown="keydown"/>
        <div class="composer-actions">
          <select v-model="model" aria-label="模型">
            <option value="fast">快速</option>
            <option value="strong">增强</option>
          </select>
          <button v-if="busy" class="stop" type="button" @click="stop">停止</button>
          <button class="send" type="button" :disabled="busy || !draft.trim()" @click="send">发送</button>
        </div>
      </div>
      <div class="foot">
        <span>回答由模型生成，请自行核对。</span>
        <button type="button" @click="clearChat">清空对话</button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.chat-page{height:100%;overflow:hidden;background:var(--bg);color:var(--text);display:flex;flex-direction:column}
.chat-bar{display:flex;align-items:center;gap:var(--sp-4);min-height:56px;padding:0 var(--sp-6);border-bottom:1px solid var(--line);background:var(--surface);flex:none}
.back{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:var(--r-md);padding:7px 12px;font-size:var(--fs-sm)}
.bar-title{font-weight:650;font-size:var(--fs-lg)}
.chat-main{width:min(900px,100%);margin:0 auto;padding:var(--sp-5) var(--sp-5) var(--sp-3);display:flex;flex-direction:column;min-height:0;flex:1}
.chat-log{flex:1;min-height:0;overflow:auto;padding:var(--sp-2) 0 var(--sp-5)}
.message{display:flex;flex-direction:column;gap:5px;margin-bottom:var(--sp-4);max-width:100%}
.message.user{align-items:flex-end}
.role{font-size:var(--fs-2xs);color:var(--subtle);padding:0 3px}
.bubble{max-width:min(760px,92%);border:1px solid var(--line);background:var(--surface);border-radius:var(--r-lg);padding:10px 13px;font-size:var(--fs-md);line-height:1.65;overflow-wrap:anywhere}
.user .bubble{background:var(--accent);border-color:var(--accent);color:var(--accent-contrast)}
.plain{white-space:pre-wrap}
.markdown :deep(p){margin:0 0 8px}.markdown :deep(p:last-child){margin-bottom:0}
.markdown :deep(pre){margin:8px 0;padding:10px;border-radius:var(--r-md);background:var(--bg);border:1px solid var(--line);overflow:auto;font-size:12px;line-height:1.55}
.markdown :deep(code){font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.92em}
.markdown :deep(p code){padding:1px 4px;border-radius:4px;background:var(--surface-2)}
.markdown :deep(strong){font-weight:650}
.typing{display:flex;gap:4px;padding:4px 2px}.typing i{width:5px;height:5px;border-radius:50%;background:var(--muted);animation:blink 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
@keyframes blink{50%{opacity:.25}}
.error{color:var(--danger);font-size:var(--fs-sm)}
.composer{flex:none;border:1px solid var(--border);border-radius:var(--r-lg);background:var(--surface);padding:var(--sp-3);box-shadow:var(--shadow-pop)}
.composer textarea{display:block;width:100%;border:0;background:transparent;color:var(--text);resize:none;min-height:52px;max-height:180px;outline:none;font-size:var(--fs-md);line-height:1.55}
.composer-actions{display:flex;justify-content:flex-end;align-items:center;gap:7px;margin-top:4px}
.composer-actions select{border:1px solid var(--line);background:var(--surface-2);color:var(--muted);border-radius:var(--r-md);padding:5px 8px;font-size:var(--fs-xs)}
.composer-actions button{border-radius:var(--r-md);padding:7px 13px;font-size:var(--fs-sm)}
.send{border:1px solid var(--accent);background:var(--accent);color:var(--accent-contrast)}
.send:disabled{opacity:.45}
.stop{border:1px solid var(--border);background:var(--surface);color:var(--text)}
.foot{display:flex;justify-content:space-between;gap:8px;padding:7px 2px 0;color:var(--subtle);font-size:var(--fs-2xs)}
.foot button{border:0;background:transparent;color:var(--muted);text-decoration:underline;text-underline-offset:3px;font-size:inherit}
@media(max-width:760px){
  .chat-bar{padding:0 var(--sp-4);gap:var(--sp-2)}
  .chat-main{padding:var(--sp-3) var(--sp-3) var(--sp-2)}
  .bubble{max-width:96%;font-size:var(--fs-sm)}
}
</style>
