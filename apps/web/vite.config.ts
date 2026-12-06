import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The API (apps/api, `wrangler dev`) serves /api on the same origin in
// production (packages/shared/src/api.ts: "Paths are relative to the platform
// origin"). In development the Vite server forwards /api to it.
const apiOrigin = process.env.NAF_API_ORIGIN ?? 'http://127.0.0.1:8787'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `@/registry/naf/…`: the registry's own import paths (fahadaali/naf-ui, .naf-version).
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    proxy: { '/api': { target: apiOrigin } },
  },
  preview: {
    port: 4174,
    strictPort: true,
  },
})
