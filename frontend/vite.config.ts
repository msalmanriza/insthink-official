import react from '@vitejs/plugin-react'
import tailwindcssVite from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcssVite()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})