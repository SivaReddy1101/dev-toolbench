import { describe, expect, it } from 'vitest';
import base32Tool from './base32';

describe('base32', () => {
  it('encodes UTF-8 text to RFC 4648 Base32', async () => {
    const result = await base32Tool.run('foobar', {
      direction: 'encode',
      padding: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('MZXW6YTBOI======');
  });

  it('decodes Base32 back to UTF-8 text', async () => {
    const result = await base32Tool.run('MZXW6YTBOI======', {
      direction: 'decode',
      padding: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('foobar');
  });

  it('returns an error for invalid Base32 input', async () => {
    const result = await base32Tool.run('1890!@#', {
      direction: 'decode',
      padding: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'Input is not valid RFC 4648 Base32 or does not decode to valid UTF-8 text.',
    );
  });
});
