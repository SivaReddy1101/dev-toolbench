# Dev Toolbench

**300 free developer tools that run in your browser.** Live at **[tools.ssrtechlabs.com](https://tools.ssrtechlabs.com)**.

Format and validate JSON, SQL, XML and YAML; encode and decode; test regular expressions; generate keys,
hashes, UUIDs and config files; convert data formats; inspect JWTs; preview ZPL labels; and much more, in 29
categories. Nothing you paste is uploaded: every tool runs on your device.

## Highlights

- **Private by design.** Tools run entirely in the browser. The only network calls are the ones a tool exists
  for (the API tester, DNS lookups over DNS-over-HTTPS, exchange rates), and the [privacy page](https://tools.ssrtechlabs.com/privacy)
  lists them.
- **Fast first load.** About 140 kB compressed before the first paint. Each tool's code is loaded only when
  you open it.
- **A real page per tool.** Every tool has its own address (`/json-formatter`), with its own title,
  description, share image and structured data, plus a sitemap.
- **Hardened.** A strict Content Security Policy (no inline or eval'd script), HSTS, a Permissions Policy and
  cross-origin isolation for the WebAssembly XSLT engine. Security contact: [`security.txt`](https://tools.ssrtechlabs.com/.well-known/security.txt).
- **Accessible.** Built to WCAG 2.2 AA: labelled controls, keyboard navigation, focus management in dialogs,
  AA contrast in light and dark themes, reduced motion.
- **Tested.** About 900 unit and regression tests, run in CI on every push.

## Tech

React 19, TypeScript and Vite; Vitest for tests; WebAssembly for libxml2/libxslt (XML Schema and XSLT).
Hosted on Cloudflare Pages. An optional desktop build adds a small FastAPI helper (`backend/`) for
the few tools a browser can't do (raw TCP/TLS checks, editing the hosts file).

## Run it locally

```bash
cd frontend
npm ci
npm run dev:web     # website mode at http://127.0.0.1:5173
npx vitest run      # tests
npm run build:web   # production build in frontend/dist
```

## Author

Built by **Sai Siva Reddy Tadi** ([SSR Tech Labs](https://ssrtechlabs.com)). Contact: contact@ssrtechlabs.com.

---

© 2026 Sai Siva Reddy Tadi. All rights reserved. The source is public to read; it is not licensed for reuse.
