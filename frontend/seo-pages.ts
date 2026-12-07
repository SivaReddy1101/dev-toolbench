/**
 * Website build only (`vite build --mode web`): after the app is built, write one HTML page per tool
 * (`dist/<tool-id>.html`, served at `/<tool-id>` by Cloudflare Pages, Netlify and Vercel with clean URLs) with its
 * own title, description, canonical link, share tags (with the share image `/og-image.png`) and structured data,
 * plus `all.html`, `privacy.html`, `404.html`,
 * `sitemap.xml` and `robots.txt`. Every page loads the same app; only the head differs, so search engines and link
 * previews see the right text before any script runs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

interface ToolPage {
  id: string;
  name: string;
  category: string;
  description: string;
}

interface PageHead {
  title: string;
  description: string;
  /** Path on the site ("/json-formatter"); left out for pages that shouldn't be indexed. */
  path?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
}

/** The share image (public/og-image.png, 1200×630) shown in link previews. */
export const SHARE_IMAGE = { path: '/og-image.png', width: 1200, height: 630 };

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderHead(template: string, site: string, siteName: string, head: PageHead): string {
  const url = head.path !== undefined ? `${site}${head.path}` : undefined;
  const tags = [
    url && `<link rel="canonical" href="${escapeHtml(url)}" />`,
    head.noindex && '<meta name="robots" content="noindex" />',
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${escapeHtml(head.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(head.description)}" />`,
    url && `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(site + SHARE_IMAGE.path)}" />`,
    `<meta property="og:image:width" content="${SHARE_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${SHARE_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(siteName)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:image" content="${escapeHtml(site + SHARE_IMAGE.path)}" />`,
    // "<" is escaped so a description can never close the script element.
    head.jsonLd && `<script type="application/ld+json">${JSON.stringify(head.jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean);
  let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(head.title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(head.description)}" />\n    ${tags.join('\n    ')}`,
  );
  return html;
}

export function sitemap(site: string, paths: string[], lastmod: string): string {
  const urls = paths.map((p) => `  <url><loc>${escapeHtml(site + p)}</loc><lastmod>${lastmod}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function seoPages({ site, siteName, product }: { site: string; siteName: string; product: string }): Plugin {
  let outDir = 'dist';
  let root = process.cwd();
  return {
    name: 'dev-toolbench:seo-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const base = site.replace(/\/+$/, '');
      const tools = JSON.parse(readFileSync(resolve(root, 'src/tools/catalogue.pages.json'), 'utf8')) as ToolPage[];
      const template = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      const suffix = ` · ${product} · ${siteName}`;
      const write = (file: string, text: string) => writeFileSync(resolve(outDir, file), text);

      write(
        'index.html',
        renderHead(template, base, siteName, {
          title: `${product} · ${siteName}`,
          description: `${tools.length} free developer tools that run in your browser: JSON, SQL, XML, regex, encoders, generators and more. What you paste is never uploaded.`,
          path: '/',
          jsonLd: { '@context': 'https://schema.org', '@type': 'WebSite', name: product, url: `${base}/`, publisher: { '@type': 'Organization', name: siteName } },
        }),
      );
      write(
        'all.html',
        renderHead(template, base, siteName, {
          title: `All tools${suffix}`,
          description: `Browse all ${tools.length} developer tools by category.`,
          path: '/all',
        }),
      );
      write(
        'privacy.html',
        renderHead(template, base, siteName, {
          title: `Privacy${suffix}`,
          description: `How ${product} handles your data: every tool runs in your browser, nothing you paste is uploaded or stored, and no cookies are set.`,
          path: '/privacy',
        }),
      );
      write(
        '404.html',
        renderHead(template, base, siteName, { title: `Page not found${suffix}`, description: 'There is no page at this address.', noindex: true }),
      );
      for (const t of tools) {
        write(
          `${t.id}.html`,
          renderHead(template, base, siteName, {
            title: `${t.name}${suffix}`,
            description: t.description,
            path: `/${t.id}`,
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'WebApplication',
              name: t.name,
              description: t.description,
              url: `${base}/${t.id}`,
              applicationCategory: 'DeveloperApplication',
              operatingSystem: 'Any (runs in the browser)',
              isAccessibleForFree: true,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
              publisher: { '@type': 'Organization', name: siteName },
            },
          }),
        );
      }
      const today = new Date().toISOString().slice(0, 10);
      write('sitemap.xml', sitemap(base, ['/', '/all', '/privacy', ...tools.map((t) => `/${t.id}`)], today));
      write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
    },
  };
}
