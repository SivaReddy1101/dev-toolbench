import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // These load .wasm files with `new URL('x.wasm', import.meta.url)`. Pre-bundling moves the JS into
  // node_modules/.vite, where the .wasm is missing, so the dev server must serve them from their own folders.
  optimizeDeps: {
    exclude: ['prettier-plugin-java', 'web-tree-sitter'],
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
