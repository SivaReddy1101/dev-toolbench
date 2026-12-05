import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import htaccessGenerator from './htaccess-generator';

describe('htaccess-generator', () => {
  it('generates .htaccess with HTTPS redirect, SPA fallback, and caching', async () => {
    const res = await htaccessGenerator.run('', getDefaultOptions(htaccessGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('RewriteEngine On');
    expect(res.output).toContain('RewriteRule . /index.html [L]');
    expect(res.output).toContain('mod_expires.c');
  });

  it('returns an error when all rule options are disabled', async () => {
    const res = await htaccessGenerator.run('', {
      ...getDefaultOptions(htaccessGenerator),
      httpsRedirect: false,
      spaFallback: false,
      enableCaching: false,
      enableCors: false,
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
