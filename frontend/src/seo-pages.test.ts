import { describe, expect, it } from 'vitest';
import { renderHead, sitemap } from '../seo-pages';

const template = `<!doctype html><html lang="en"><head>
    <title>Dev Toolbench · SSR Tech Labs</title>
    <meta name="description" content="old" />
    <meta name="author" content="x" />
  </head><body><div id="root"></div></body></html>`;

describe('per-tool pages', () => {
  it('sets title, description, canonical, share tags and structured data', () => {
    const html = renderHead(template, 'https://tools.example', 'Studio', {
      title: 'JSON <Formatter>',
      description: 'Format "JSON" & more',
      path: '/json-formatter',
      jsonLd: { name: '</script><b>' },
    });
    expect(html).toContain('<title>JSON &lt;Formatter&gt;</title>');
    expect(html).toContain('<meta name="description" content="Format &quot;JSON&quot; &amp; more" />');
    expect(html).toContain('<link rel="canonical" href="https://tools.example/json-formatter" />');
    expect(html).toContain('<meta property="og:url" content="https://tools.example/json-formatter" />');
    expect(html).toContain('\\u003c/script>');
    expect(html).not.toContain('content="old"');
    expect(html).toContain('<meta property="og:image" content="https://tools.example/og-image.png" />');
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain('<meta name="twitter:image" content="https://tools.example/og-image.png" />');
    expect(html).toContain('<meta name="author" content="x" />');
  });

  it('marks pages that should not be indexed and gives them no canonical', () => {
    const html = renderHead(template, 'https://tools.example', 'Studio', { title: 'Not found', description: 'd', noindex: true });
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).not.toContain('canonical');
  });

  it('gives the privacy page its own head', () => {
    const html = renderHead(template, 'https://tools.example', 'Studio', { title: 'Privacy', description: 'Runs in your browser', path: '/privacy' });
    expect(html).toContain('<link rel="canonical" href="https://tools.example/privacy" />');
    expect(html).toContain('<title>Privacy</title>');
    expect(html).not.toContain('noindex');
  });

  it('writes a sitemap', () => {
    const xml = sitemap('https://tools.example', ['/', '/privacy', '/a&b'], '2026-12-07');
    expect(xml).toContain('<loc>https://tools.example/</loc><lastmod>2026-12-07</lastmod>');
    expect(xml).toContain('<loc>https://tools.example/privacy</loc>');
    expect(xml).toContain('<loc>https://tools.example/a&amp;b</loc>');
  });
});
