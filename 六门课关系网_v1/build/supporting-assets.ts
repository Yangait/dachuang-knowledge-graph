import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

const reportName = '关系资料明细.html'
const dataName = 'data/knowledge-graph.json'
const placeholder = '__KNOWLEDGE_GRAPH_JSON__'

/** The auxiliary report and its download always use the same canonical JSON as Vue. */
export function supportingAssets(): Plugin {
  let root = ''
  const templatePath = () => resolve(root, 'resources/关系资料明细.template.html')
  const dataPath = () => resolve(root, dataName)

  async function renderReport() {
    const [template, json] = await Promise.all([
      readFile(templatePath(), 'utf8'), readFile(dataPath(), 'utf8'),
    ])
    if (template.split(placeholder).length !== 2) {
      throw new Error('资料明细模板必须且只能包含一个知识数据占位符。')
    }
    // Escape HTML-sensitive characters so data cannot terminate the JSON script element.
    const embedded = JSON.stringify(JSON.parse(json.replace(/^\uFEFF/, '')))
      .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
    return { html: template.replace(placeholder, () => embedded), json }
  }

  return {
    name: 'knowledge-supporting-assets',
    configResolved(config) { root = config.root },
    configureServer(server) {
      server.watcher.add([templatePath(), dataPath()])
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') { next(); return }
        let pathname: string
        try { pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname) }
        catch { next(); return }
        // ES module imports must still pass through Vite's JSON transformation.
        if (pathname === '/' + dataName && new URL(request.url ?? '/', 'http://localhost').searchParams.has('import')) { next(); return }
        if (pathname !== '/' + reportName && pathname !== '/' + dataName) { next(); return }
        void renderReport().then(({ html, json }) => {
          const isReport = pathname === '/' + reportName
          response.statusCode = 200
          response.setHeader('Content-Type', isReport ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-store')
          response.end(request.method === 'HEAD' ? undefined : isReport ? html : json)
        }).catch(next)
      })
    },
    async generateBundle() {
      const { html, json } = await renderReport()
      this.emitFile({ type: 'asset', fileName: reportName, source: html })
      this.emitFile({ type: 'asset', fileName: dataName, source: json })
    },
  }
}
