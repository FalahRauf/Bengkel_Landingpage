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
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          // Keep the estimator's glTF tooling out of the hero's Three.js bundle.
          if (/(GLTFLoader|meshopt_decoder\.module)\.js$/.test(id)) return 'service-loader'
          if (/node_modules[\\/]three[\\/]/.test(id)) return 'vendor-three'
          if (/node_modules[\\/](motion|motion-dom|motion-utils)[\\/]/.test(id)) return 'vendor-motion'
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react'
        },
      },
    },
  },
  preview: {
    headers: {
      'Cache-Control': 'no-store',
    },
  },
})
