import { describe, expect, it } from 'vitest';
import urlCodecTool from './url-codec';

describe('url-codec', () => {
  it('encodes URL components', async () => {
    const result = await urlCodecTool.run('a=1&b=hello world', {
      direction: 'encode',
      mode: 'component',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a%3D1%26b%3Dhello%20world');
  });

  it('decodes full URLs', async () => {
    const result = await urlCodecTool.run('https://example.com/a%20b?q=1', {
      direction: 'decode',
      mode: 'full',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('https://example.com/a b?q=1');
  });

  it('returns an error for malformed percent-encoding', async () => {
    const result = await urlCodecTool.run('%E0%A4%A', {
      direction: 'decode',
      mode: 'component',
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Input contains malformed percent-encoding.');
  });
});
