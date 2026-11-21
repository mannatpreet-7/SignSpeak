import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    ssr: 'smoke/ssr-check.jsx',
    outDir: 'smoke-dist',
    minify: false,
  },
})
