import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const sitemapGenerator: TextToolDefinition = {
  id: 'sitemap-generator',
  name: 'Sitemap Generator',
  category: 'SEO & Website',
  description: 'Convert a list of URLs into a valid sitemap.xml document.',
  keywords: ['Sitemap.xml Maker', 'xml sitemap generator', 'seo', 'sitemap', 'sitemap.xml', 'xml', 'urls', 'crawler'],
  kind: 'text',
  inputLabel: 'URLs (one per line)',
  inputPlaceholder: 'https://example.com/\nhttps://example.com/about\nhttps://example.com/blog',
  outputLabel: 'Generated sitemap.xml',
  options: [
    {
      id: 'changefreq',
      label: 'Change Frequency',
      type: 'select',
      defaultValue: 'weekly',
      choices: [
        { value: '', label: 'Omit' },
        { value: 'always', label: 'always' },
        { value: 'hourly', label: 'hourly' },
        { value: 'daily', label: 'daily' },
        { value: 'weekly', label: 'weekly' },
        { value: 'monthly', label: 'monthly' },
        { value: 'yearly', label: 'yearly' },
        { value: 'never', label: 'never' },
      ],
    },
    {
      id: 'priority',
      label: 'Priority',
      type: 'select',
      defaultValue: '0.8',
      choices: [
        { value: '', label: 'Omit' },
        { value: '1.0', label: '1.0' },
        { value: '0.9', label: '0.9' },
        { value: '0.8', label: '0.8' },
        { value: '0.7', label: '0.7' },
        { value: '0.5', label: '0.5' },
        { value: '0.3', label: '0.3' },
        { value: '0.1', label: '0.1' },
      ],
    },
    {
      id: 'includeLastmod',
      label: 'Include <lastmod>',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'lastmodDate',
      label: 'Lastmod Date (YYYY-MM-DD, optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'Today (UTC) if empty',
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const rawLines = input
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      if (rawLines.length === 0) {
        return { output: '', error: 'Please enter at least one URL (one per line).' };
      }

      const uniqueUrls: string[] = [];
      const seen = new Set<string>();

      for (let i = 0; i < rawLines.length; i++) {
        const url = rawLines[i];
        if (!isValidHttpUrl(url)) {
          return {
            output: '',
            error: `Invalid URL on line ${i + 1}: "${url}". Must be a valid http:// or https:// URL.`,
          };
        }
        if (!seen.has(url)) {
          seen.add(url);
          uniqueUrls.push(url);
        }
      }

      const changefreq = String(options.changefreq ?? 'weekly');
      const priority = String(options.priority ?? '0.8');
      const includeLastmod = Boolean(options.includeLastmod ?? true);
      const customLastmod = String(options.lastmodDate ?? '').trim();

      if (includeLastmod && customLastmod && !/^\d{4}-\d{2}-\d{2}$/.test(customLastmod)) {
        return { output: '', error: 'Lastmod date must be in YYYY-MM-DD format.' };
      }

      const lastmod = includeLastmod ? (customLastmod || new Date().toISOString().slice(0, 10)) : '';

      const urlEntries = uniqueUrls.map((url) => {
        const inner: string[] = [`    <loc>${escapeXml(url)}</loc>`];
        if (lastmod) {
          inner.push(`    <lastmod>${lastmod}</lastmod>`);
        }
        if (changefreq) {
          inner.push(`    <changefreq>${changefreq}</changefreq>`);
        }
        if (priority) {
          inner.push(`    <priority>${priority}</priority>`);
        }
        return `  <url>\n${inner.join('\n')}\n  </url>`;
      });

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urlEntries,
        '</urlset>',
      ].join('\n');

      return {
        output: xml,
        info: `Generated sitemap.xml with ${uniqueUrls.length} URL${uniqueUrls.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate sitemap.xml.',
      };
    }
  },
};

export default sitemapGenerator;
