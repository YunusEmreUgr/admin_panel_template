import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const target = process.env.API_URL || 'http://localhost:5212'

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true, proxy: { '/api': target, '/uploads': target } },
})
