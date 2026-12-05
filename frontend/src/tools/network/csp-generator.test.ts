import { describe, expect, it } from 'vitest';
import tool from './csp-generator';

describe('csp-generator', () => {
  it('generates an HTTP Content-Security-Policy header', async () => {
    const res = await tool.run('', {
      defaultSrc: "'self'",
      scriptSrc: "'self'",
      styleSrc: '',
      imgSrc: "'self' data:",
      connectSrc: '',
      fontSrc: '',
      objectSrc: "'none'",
      frameAncestors: "'none'",
      upgradeInsecure: true,
      format: 'header',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe(
      "Content-Security-Policy: default-src 'self'; script-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests",
    );
  });

  it('returns an error when all directives are empty', async () => {
    const res = await tool.run('', {
      defaultSrc: '',
      scriptSrc: '',
      styleSrc: '',
      imgSrc: '',
      connectSrc: '',
      fontSrc: '',
      objectSrc: '',
      frameAncestors: '',
      upgradeInsecure: false,
      format: 'header',
    });
    expect(res.output).toBe('');
    expect(res.error).toBeTruthy();
  });
});
