import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { seoPages } from './seo-pages';

// libxslt-wasm (XSLT in the XML workbench) is built with threads, so it needs shared memory, which browsers allow only
// on a cross-origin isolated page. "credentialless" keeps images and other files from other sites loading (sent
// without cookies). The desktop app sends the same headers (packaging/launcher.py); a hosted site must send them too.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
};

export default defineConfig(({ mode }) => ({
  // The website build also writes a page per tool, a sitemap and robots.txt (seo-pages.ts).
  plugins: [
    react(),
    ...(mode === 'web'
      ? [seoPages({ site: loadEnv(mode, process.cwd(), '').VITE_SITE_URL || 'https://tools.ssrtechlabs.com', siteName: 'SSR Tech Labs', product: 'Dev Toolbench' })]
      : []),
  ],
  // the XML engines (libxml2-wasm, libxslt-wasm) use top-level await
  build: { target: 'es2022' },
  // libxslt-wasm starts its threads as module workers
  worker: { format: 'es' },
  // These load .wasm files with `new URL('x.wasm', import.meta.url)`. Pre-bundling moves the JS into
  // node_modules/.vite, where the .wasm is missing, so the dev server must serve them from their own folders.
  optimizeDeps: {
    exclude: ['prettier-plugin-java', 'web-tree-sitter', 'libxslt-wasm'],
    esbuildOptions: { target: 'es2022' },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    headers: isolation,
  },
  preview: { headers: isolation },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
