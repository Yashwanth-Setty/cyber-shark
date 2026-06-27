import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Electron on Windows resolves localhost → 127.0.0.1 (IPv4).
    // Without an explicit host, Vite may bind only to [::1], causing a blank window.
    host: '127.0.0.1',
  },
})
