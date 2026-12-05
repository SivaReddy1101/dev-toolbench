import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const metaTagGenerator: TextToolDefinition = {
  id: 'meta-tag-generator',
  name: 'Meta Tag Generator',
  category: 'SEO & Website',
  description: 'Generate standard HTML <meta>, Open Graph (og:*), and Twitter Card tags.',
  keywords: ['SEO & Social Share Tags Maker', 'html meta & social tag generator', 'seo', 'meta', 'open graph', 'og', 'twitter card', 'html', 'head'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  inputLabel: 'Optional Page Title Override',
  inputPlaceholder: 'Leave empty to use Title option',
  outputLabel: 'Generated HTML Meta Tags',
  options: [
    {
      id: 'title',
      label: 'Page Title',
      type: 'text',
      defaultValue: 'My Awesome Page',
      placeholder: 'My Awesome Page',
    },
    {
      id: 'description',
      label: 'Meta Description',
      type: 'text',
      defaultValue: 'A concise description of the page content for search engines and social media.',
      placeholder: 'Page description...',
    },
    {
      id: 'url',
      label: 'Canonical URL',
      type: 'text',
      defaultValue: 'https://example.com/',
      placeholder: 'https://example.com/',
    },
    {
      id: 'image',
      label: 'Social Preview Image URL',
      type: 'text',
      defaultValue: 'https://example.com/og-image.png',
      placeholder: 'https://example.com/og-image.png',
    },
    {
      id: 'siteName',
      label: 'Site Name (og:site_name)',
      type: 'text',
      defaultValue: 'Example Site',
      placeholder: 'Example Site',
    },
    {
      id: 'author',
      label: 'Author (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'Jane Doe',
    },
    {
      id: 'keywords',
      label: 'Keywords (optional, comma-separated)',
      type: 'text',
      defaultValue: '',
      placeholder: 'developer, tools, seo',
    },
    {
      id: 'robots',
      label: 'Robots Directive',
      type: 'select',
      defaultValue: 'index, follow',
      choices: [
        { value: 'index, follow', label: 'index, follow' },
        { value: 'noindex, follow', label: 'noindex, follow' },
        { value: 'index, nofollow', label: 'index, nofollow' },
        { value: 'noindex, nofollow', label: 'noindex, nofollow' },
      ],
    },
    {
      id: 'ogType',
      label: 'Open Graph Type',
      type: 'select',
      defaultValue: 'website',
      choices: [
        { value: 'website', label: 'website' },
        { value: 'article', label: 'article' },
        { value: 'product', label: 'product' },
        { value: 'profile', label: 'profile' },
      ],
    },
    {
      id: 'twitterCard',
      label: 'Twitter Card Type',
      type: 'select',
      defaultValue: 'summary_large_image',
      choices: [
        { value: 'summary_large_image', label: 'summary_large_image' },
        { value: 'summary', label: 'summary' },
        { value: 'app', label: 'app' },
        { value: 'player', label: 'player' },
      ],
    },
    {
      id: 'twitterHandle',
      label: 'Twitter Handle (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: '@example',
    },
    {
      id: 'includeViewportCharset',
      label: 'Include charset & viewport tags',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const title = (input.trim() || String(options.title ?? '')).trim();
      const description = String(options.description ?? '').trim();
      const url = String(options.url ?? '').trim();
      const image = String(options.image ?? '').trim();
      const siteName = String(options.siteName ?? '').trim();
      const author = String(options.author ?? '').trim();
      const keywords = String(options.keywords ?? '').trim();
      const robots = String(options.robots ?? 'index, follow');
      const ogType = String(options.ogType ?? 'website');
      const twitterCard = String(options.twitterCard ?? 'summary_large_image');
      const twitterHandle = String(options.twitterHandle ?? '').trim();
      const includeViewportCharset = Boolean(options.includeViewportCharset ?? true);

      if (!title) {
        return { output: '', error: 'Please provide a page title.' };
      }

      const tags: string[] = [];

      if (includeViewportCharset) {
        tags.push('<meta charset="UTF-8" />');
        tags.push('<meta name="viewport" content="width=device-width, initial-scale=1.0" />');
      }

      tags.push(`<title>${escapeHtmlText(title)}</title>`);
      if (description) {
        tags.push(`<meta name="description" content="${escapeHtmlAttr(description)}" />`);
      }
      if (keywords) {
        tags.push(`<meta name="keywords" content="${escapeHtmlAttr(keywords)}" />`);
      }
      if (author) {
        tags.push(`<meta name="author" content="${escapeHtmlAttr(author)}" />`);
      }
      tags.push(`<meta name="robots" content="${escapeHtmlAttr(robots)}" />`);

      if (url) {
        tags.push(`<link rel="canonical" href="${escapeHtmlAttr(url)}" />`);
      }

      // Open Graph
      tags.push('');
      tags.push('<!-- Open Graph / Facebook -->');
      tags.push(`<meta property="og:type" content="${escapeHtmlAttr(ogType)}" />`);
      tags.push(`<meta property="og:title" content="${escapeHtmlAttr(title)}" />`);
      if (description) {
        tags.push(`<meta property="og:description" content="${escapeHtmlAttr(description)}" />`);
      }
      if (url) {
        tags.push(`<meta property="og:url" content="${escapeHtmlAttr(url)}" />`);
      }
      if (image) {
        tags.push(`<meta property="og:image" content="${escapeHtmlAttr(image)}" />`);
      }
      if (siteName) {
        tags.push(`<meta property="og:site_name" content="${escapeHtmlAttr(siteName)}" />`);
      }

      // Twitter Card
      tags.push('');
      tags.push('<!-- Twitter -->');
      tags.push(`<meta name="twitter:card" content="${escapeHtmlAttr(twitterCard)}" />`);
      tags.push(`<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`);
      if (description) {
        tags.push(`<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`);
      }
      if (image) {
        tags.push(`<meta name="twitter:image" content="${escapeHtmlAttr(image)}" />`);
      }
      if (twitterHandle) {
        const normalizedHandle = twitterHandle.startsWith('@') ? twitterHandle : `@${twitterHandle}`;
        tags.push(`<meta name="twitter:site" content="${escapeHtmlAttr(normalizedHandle)}" />`);
      }

      return {
        output: tags.join('\n'),
        info: 'Generated HTML, Open Graph, and Twitter Card meta tags',
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate meta tags.',
      };
    }
  },
};

export default metaTagGenerator;
