import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy all /groq-api requests to Groq, bypassing browser CORS
      '/groq-api': {
        target: 'https://api.groq.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/groq-api/, ''),
      },
      // Proxy Stability API requests
      '/stability-api': {
        target: 'https://api.stability.ai',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/stability-api/, ''),
      }
    }
  }
})
