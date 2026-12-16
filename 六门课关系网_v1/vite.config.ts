import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { supportingAssets } from './build/supporting-assets.ts'

export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss(), supportingAssets(), Components({
    resolvers: [ElementPlusResolver()],
    dts: 'src/components.d.ts',
  })],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4176, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Stable data and library chunks can stay cached when only the Vue UI changes.
          // Capture dependencies recursively (Rolldown's default) to preserve execution order.
          groups: [
            { name: 'knowledge-data', test: /[\\/]data[\\/]knowledge-graph\.json$/, priority: 60 },
            { name: 'vue-runtime', test: /[\\/]node_modules[\\/](?:vue|@vue[\\/][^\\/]+)[\\/]/, priority: 50 },
            { name: 'graph-core', test: /[\\/]node_modules[\\/]@antv[\\/]g-lite[\\/]/, priority: 45 },
            { name: 'graph-renderer', test: /[\\/]node_modules[\\/]@antv[\\/](?:g|g-lite|g-canvas|g-math|g-camera-api|g-dom-mutation-observer-api|g-css-layout-api|g-plugin-[^\\/]+)[\\/]/, priority: 40 },
            { name: 'graph-layout', test: /[\\/]node_modules[\\/]@antv[\\/](?:layout|algorithm|hierarchy|graphlib)[\\/]/, priority: 30 },
            { name: 'graph-vendor', test: /[\\/]node_modules[\\/]@antv[\\/]/, priority: 20 },
            { name: 'element-plus', test: /[\\/]node_modules[\\/](?:element-plus|@element-plus[\\/][^\\/]+)[\\/]/, priority: 10 },
            { name: 'vendor', test: /[\\/]node_modules[\\/]/, priority: 0 },
          ],
        },
      },
    },
  },
})
