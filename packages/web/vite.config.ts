import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,        // listen on 0.0.0.0 (useful from the Pi)
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000' // forward API calls to Fastify dev
    }
  }
})
