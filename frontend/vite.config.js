import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Flask API runs on 127.0.0.1:5000. In dev, every request to /api/* is
// forwarded there (and /api is stripped), so the browser never hits CORS.
// To call the API directly instead, set VITE_API_URL (see .env.example).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
