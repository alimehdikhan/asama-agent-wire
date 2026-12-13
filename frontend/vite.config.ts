import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // The browser calls /api/...; Vite forwards it to FastAPI, so there are no CORS issues in dev.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        configure: (proxy) => {
          // Node holds response headers until the first body chunk. For the live stream that means
          // EventSource stays "connecting" until the first event (up to 15s). Flush them right away.
          proxy.on('proxyRes', (proxyRes, _req, res) => {
            if (String(proxyRes.headers['content-type'] ?? '').includes('text/event-stream')) {
              process.nextTick(() => res.flushHeaders())
            }
          })
        },
      },
    },
  },
})
