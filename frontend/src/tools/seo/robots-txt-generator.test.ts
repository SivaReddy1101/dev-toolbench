import { describe, it, expect } from 'vitest';
import robotsTxtGenerator from './robots-txt-generator';
import { getDefaultOptions } from '../types';

describe('robots-txt-generator', () => {
  it('generates allow-all robots.txt with sitemap by default', () => {
    const opts = getDefaultOptions(robotsTxtGenerator);
    const res = robotsTxtGenerator.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('User-agent: *');
    expect(res.output).toContain('Disallow:');
    expect(res.output).toContain('Sitemap: https://example.com/sitemap.xml');
  });

  it('generates custom disallow/allow rules and crawl-delay', () => {
    const opts = {
      ...getDefaultOptions(robotsTxtGenerator),
      policy: 'custom',
      disallowPaths: '/admin/, /api/',
      allowPaths: '/api/public/',
      crawlDelay: 5,
    };
    const res = robotsTxtGenerator.run('/secret/', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Disallow: /admin/');
    expect(res.output).toContain('Disallow: /api/');
    expect(res.output).toContain('Disallow: /secret/');
    expect(res.output).toContain('Allow: /api/public/');
    expect(res.output).toContain('Crawl-delay: 5');
  });

  it('returns an error for empty userAgent or invalid sitemapUrl', () => {
    const emptyAgent = { ...getDefaultOptions(robotsTxtGenerator), userAgent: '' };
    expect(robotsTxtGenerator.run('', emptyAgent).error).toBeTruthy();

    const badSitemap = { ...getDefaultOptions(robotsTxtGenerator), sitemapUrl: 'not-a-url' };
    expect(robotsTxtGenerator.run('', badSitemap).error).toBeTruthy();
  });
});
