import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // xrpl.js relies on Node globals (Buffer / process) that must be
    // polyfilled to run in the browser.
    nodePolyfills({
      globals: { Buffer: true, global: true, process: true },
    }),
  ],
})
