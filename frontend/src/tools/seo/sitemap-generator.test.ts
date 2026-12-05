import { describe, it, expect } from 'vitest';
import sitemapGenerator from './sitemap-generator';
import { getDefaultOptions } from '../types';

describe('sitemap-generator', () => {
  it('generates valid sitemap.xml from a list of URLs', () => {
    const opts = {
      ...getDefaultOptions(sitemapGenerator),
      lastmodDate: '2026-01-15',
    };
    const res = sitemapGenerator.run('https://example.com/\nhttps://example.com/about?a=1&b=2\nhttps://example.com/', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(res.output).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(res.output).toContain('<loc>https://example.com/</loc>');
    expect(res.output).toContain('<loc>https://example.com/about?a=1&amp;b=2</loc>');
    expect(res.output).toContain('<lastmod>2026-01-15</lastmod>');
    expect(res.output).toContain('<changefreq>weekly</changefreq>');
    expect(res.output).toContain('<priority>0.8</priority>');
    // Deduplicated to 2 URLs
    expect(res.output.match(/<url>/g)).toHaveLength(2);
  });

  it('returns an error on empty input, invalid URL, or invalid date', () => {
    const opts = getDefaultOptions(sitemapGenerator);
    expect(sitemapGenerator.run('', opts).error).toBeTruthy();
    expect(sitemapGenerator.run('ftp://example.com/file', opts).error).toBeTruthy();
    expect(sitemapGenerator.run('https://example.com/', { ...opts, lastmodDate: '01-15-2026' }).error).toBeTruthy();
  });
});
