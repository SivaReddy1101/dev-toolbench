import { describe, expect, it } from 'vitest';
import jwtDecoderTool from './jwt-decoder';

function toBase64Url(obj: unknown): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('jwt-decoder', () => {
  it('decodes JWT header, payload, and expiration status', async () => {
    const header = toBase64Url({ alg: 'HS256', typ: 'JWT' });
    const payload = toBase64Url({ sub: '1234567890', name: 'Alice', exp: 1700000000 });
    const token = `${header}.${payload}.sig123`;

    const result = await jwtDecoderTool.run(token, {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('"alg": "HS256"');
    expect(result.output).toContain('"name": "Alice"');
    expect(result.output).toContain('Expires (exp): 1700000000 (2023-11-14T22:13:20.000Z)');
    expect(result.output).toContain('Status: EXPIRED');
  });

  it('returns an error for malformed JWT structure', async () => {
    const result = await jwtDecoderTool.run('only.two', {});

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'JWT must have 3 dot-separated parts (header.payload.signature).',
    );
  });
});
