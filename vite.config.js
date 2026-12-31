import { defineConfig } from 'vite'
import { rotorMarkup } from './tools/rotorMarkup.js'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'workshop-loader',
      transformIndexHtml: (html) => html.replace('<!-- workshop-loader -->', rotorMarkup()),
    },
  ],
  preview: {
    headers: {
      'Cache-Control': 'no-store',
    },
  },
})
