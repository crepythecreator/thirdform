import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createLearningHandler } from './server/learning.mjs'

export default defineConfig({
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**', '**/server/**', '**/*.sqlite{,-*}'],
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'learning-api',
      configureServer(server) {
        server.middlewares.use(createLearningHandler())
      },
      configurePreviewServer(server) {
        server.middlewares.use(createLearningHandler())
      },
    },
  ],
})
