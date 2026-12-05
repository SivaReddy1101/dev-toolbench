import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function splitPaths(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

const robotsTxtGenerator: TextToolDefinition = {
  id: 'robots-txt-generator',
  name: 'robots.txt Generator',
  category: 'SEO & Website',
  description: 'Generate a standard robots.txt file for search engine crawlers.',
  keywords: ['robots.txt Maker', 'robots.txt generator', 'seo', 'robots', 'robots.txt', 'crawler', 'sitemap', 'disallow', 'allow'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  inputLabel: 'Additional Disallow Paths (one per line, optional)',
  inputPlaceholder: '/tmp/\n/internal/',
  outputLabel: 'Generated robots.txt',
  options: [
    {
      id: 'policy',
      label: 'Crawl Policy',
      type: 'select',
      defaultValue: 'allow-all',
      choices: [
        { value: 'allow-all', label: 'Allow All' },
        { value: 'disallow-all', label: 'Disallow All' },
        { value: 'custom', label: 'Custom Paths' },
      ],
    },
    {
      id: 'userAgent',
      label: 'User-agent',
      type: 'text',
      defaultValue: '*',
      placeholder: '*',
    },
    {
      id: 'disallowPaths',
      label: 'Disallow Paths (comma-separated)',
      type: 'text',
      defaultValue: '/admin/, /private/',
      placeholder: '/admin/, /private/',
    },
    {
      id: 'allowPaths',
      label: 'Allow Paths (comma-separated)',
      type: 'text',
      defaultValue: '',
      placeholder: '/public/',
    },
    {
      id: 'crawlDelay',
      label: 'Crawl-delay (seconds, 0 to omit)',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 120,
    },
    {
      id: 'sitemapUrl',
      label: 'Sitemap URL (optional)',
      type: 'text',
      defaultValue: 'https://example.com/sitemap.xml',
      placeholder: 'https://example.com/sitemap.xml',
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const policy = String(options.policy ?? 'allow-all');
      const userAgent = String(options.userAgent ?? '*').trim();
      const crawlDelay = Number(options.crawlDelay ?? 0);
      const sitemapUrl = String(options.sitemapUrl ?? '').trim();

      if (!userAgent) {
        return { output: '', error: 'User-agent cannot be empty.' };
      }
      if (Number.isNaN(crawlDelay) || crawlDelay < 0) {
        return { output: '', error: 'Crawl-delay must be 0 or greater.' };
      }
      if (sitemapUrl && !/^https?:\/\/\S+$/i.test(sitemapUrl)) {
        return { output: '', error: 'Sitemap URL must start with http:// or https://.' };
      }

      const lines: string[] = [`User-agent: ${userAgent}`];

      const extraDisallows = splitPaths(input);

      if (policy === 'disallow-all') {
        lines.push('Disallow: /');
      } else if (policy === 'allow-all') {
        if (extraDisallows.length > 0) {
          for (const path of extraDisallows) {
            lines.push(`Disallow: ${path}`);
          }
        } else {
          lines.push('Disallow:');
        }
      } else {
        const disallows = [...splitPaths(String(options.disallowPaths ?? '')), ...extraDisallows];
        const allows = splitPaths(String(options.allowPaths ?? ''));
        if (disallows.length === 0 && allows.length === 0) {
          lines.push('Disallow:');
        } else {
          for (const path of disallows) {
            lines.push(`Disallow: ${path}`);
          }
          for (const path of allows) {
            lines.push(`Allow: ${path}`);
          }
        }
      }

      if (crawlDelay > 0) {
        lines.push(`Crawl-delay: ${Math.floor(crawlDelay)}`);
      }

      if (sitemapUrl) {
        lines.push('');
        lines.push(`Sitemap: ${sitemapUrl}`);
      }

      return {
        output: lines.join('\n'),
        info: `Generated robots.txt (${policy})`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate robots.txt.',
      };
    }
  },
};

export default robotsTxtGenerator;
