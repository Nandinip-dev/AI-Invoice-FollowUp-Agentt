import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/health': 'http://localhost:8000',
      '/invoices': 'http://localhost:8000',
      '/drafts': 'http://localhost:8000',
      '/audit': 'http://localhost:8000',
      '/run': 'http://localhost:8000',
      '/system': 'http://localhost:8000',
    },
  },
})
