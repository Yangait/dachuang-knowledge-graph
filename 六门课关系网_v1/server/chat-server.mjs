import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 4176)
const KEY = process.env.DASHSCOPE_API_KEY
const BASE = (process.env.DASHSCOPE_BASE_URL || '').replace(/\/+$/, '')
const MODELS = {
  fast: process.env.FAST_MODEL || 'qwen3.5-flash',
  strong: process.env.STRONG_MODEL || 'qwen3.7-plus',
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(body)
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', chunk => {
      size += chunk.length
      if (size > 1_000_000) { reject(new Error('body too large')); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch { reject(new Error('invalid json')) } })
    req.on('error', reject)
  })
}

const limits = new Map()
function rateLimited(req) {
  const ip = req.socket.remoteAddress || 'local'
  const now = Date.now()
  const item = limits.get(ip) || { at: now, count: 0 }
  if (now - item.at > 60_000) { item.at = now; item.count = 0 }
  item.count++
  limits.set(ip, item)
  return item.count > 20
}

function sse(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`)
}

async function chat(req, res) {
  if (!KEY || !BASE) { send(res, 503, JSON.stringify({ error: '模型未配置' })); return }
  if (rateLimited(req)) { send(res, 429, JSON.stringify({ error: '请求过于频繁，请稍后再试' })); return }
  let body
  try { body = await readJson(req) } catch { send(res, 400, JSON.stringify({ error: '请求格式错误' })); return }
  const modelKey = body.model === 'strong' ? 'strong' : 'fast'
  const input = Array.isArray(body.messages) ? body.messages : []
  const messages = input
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-20)
    .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }))
  if (!messages.some(m => m.role === 'user')) { send(res, 400, JSON.stringify({ error: '请输入问题' })); return }

  const upstream = new AbortController()
  req.on('close', () => upstream.abort())
  let response
  try {
    response = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: MODELS[modelKey],
        stream: true,
        temperature: 0.6,
        messages: [
          { role: 'system', content: '你是一个计算机课程问答助手。回答准确、直接、可操作；不确定时明确说明。不要编造不存在的资料或链接。' },
          ...messages,
        ],
      }),
      signal: upstream.signal,
    })
  } catch {
    send(res, 502, JSON.stringify({ error: '模型连接失败' }))
    return
  }
  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => '')
    console.error('upstream', response.status, detail.slice(0, 300))
    send(res, 502, JSON.stringify({ error: '模型暂时不可用' }))
    return
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  sse(res, { type: 'start', model: MODELS[modelKey] })
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const parts = buffer.split('\n\n')
      buffer = parts.pop() || ''
      for (const part of parts) {
        for (const line of part.split('\n')) {
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (!data) continue
          if (data === '[DONE]') { sse(res, { type: 'done' }); res.end(); return }
          try {
            const json = JSON.parse(data)
            const delta = json.choices?.[0]?.delta?.content
            if (typeof delta === 'string' && delta) sse(res, { type: 'delta', content: delta })
          } catch { /* ignore malformed keepalive */ }
        }
      }
    }
    sse(res, { type: 'done' })
    res.end()
  } catch {
    try { sse(res, { type: 'error', message: '生成中断' }); res.end() } catch { /* closed */ }
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`)
  if (url.pathname === '/api/health') {
    send(res, 200, JSON.stringify({ ok: true, configured: Boolean(KEY && BASE), model: MODELS.fast, strong: MODELS.strong }))
    return
  }
  if (url.pathname === '/api/chat' && req.method === 'POST') { await chat(req, res); return }
  if (url.pathname.startsWith('/api/')) { send(res, 404, JSON.stringify({ error: 'not found' })); return }

  let file = path.join(DIST, decodeURIComponent(url.pathname))
  if (!path.resolve(file).startsWith(path.resolve(DIST))) { send(res, 403, 'Forbidden', 'text/plain; charset=utf-8'); return }
  try {
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
    const body = fs.readFileSync(file)
    send(res, 200, body, MIME[path.extname(file)] || 'application/octet-stream')
  } catch {
    send(res, 404, 'Not Found', 'text/plain; charset=utf-8')
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`chat server: http://127.0.0.1:${PORT}`)
  console.log(`model: ${MODELS.fast} / ${MODELS.strong} (${KEY && BASE ? 'configured' : 'missing key'})`)
})
