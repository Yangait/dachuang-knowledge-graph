import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { plan, meta } from './plan-core.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 4176)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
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
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch { reject(new Error('invalid json')) }
    })
    req.on('error', reject)
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`)
  if (url.pathname === '/api/health') {
    send(res, 200, JSON.stringify({ ok: true, modelConfigured: meta.modelConfigured }))
    return
  }
  if (url.pathname === '/api/meta') {
    send(res, 200, JSON.stringify(meta))
    return
  }
  if (url.pathname === '/api/plan' && req.method === 'POST') {
    try {
      const body = await readJson(req)
      const result = await plan(body.question, body.role, Array.isArray(body.known_courses) ? body.known_courses : [])
      if (result.error) { send(res, 400, JSON.stringify(result)); return }
      send(res, 200, JSON.stringify(result))
    } catch (error) {
      send(res, 400, JSON.stringify({ error: error instanceof Error ? error.message : '请求失败' }))
    }
    return
  }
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
  console.log(`learning-plan server: http://127.0.0.1:${PORT}`)
  console.log(`model: ${meta.modelConfigured ? 'configured' : 'rule fallback'}`)
})
