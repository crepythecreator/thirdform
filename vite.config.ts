import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { mountNestApi } from './server/nest-app.mjs'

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
      configureServer: mountNestApi,
      configurePreviewServer: mountNestApi,
    },
  ],
})
