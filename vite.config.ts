import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// HOST and PORT come from the environment so the evaluator can pin the dev server.
const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 5173)

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // The evaluator supplies VITE_API_BASE_URL or REACT_APP_API_BASE_URL; expose both.
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: {
    host,
    port,
    strictPort: true,
  },
})
