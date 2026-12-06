import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Unit tests: pure helpers only, in Node (no DOM).
// The station screens were checked by rendering them against a mocked API.
export default defineConfig({
  // The registry's own import paths, as in vite.config.ts.
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['test/unit/**/*.test.ts'],
    environment: 'node',
  },
})
