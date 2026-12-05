import { describe, expect, it } from 'vitest';
import hmacGeneratorTool from './hmac-generator';

describe('hmac-generator', () => {
  it('computes RFC 4231 test vector HMAC-SHA256 in hex', async () => {
    const result = await hmacGeneratorTool.run('Hi There', {
      secret: '\x0b'.repeat(20),
      algorithm: 'SHA-256',
      encoding: 'hex',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
    );
  });

  it('computes HMAC-SHA512 and HMAC-SHA1 in base64', async () => {
    const sha512Res = await hmacGeneratorTool.run('hello', {
      secret: 'secret',
      algorithm: 'SHA-512',
      encoding: 'base64',
    });
    expect(sha512Res.error).toBeUndefined();
    expect(sha512Res.output.length).toBeGreaterThan(0);

    const sha1Res = await hmacGeneratorTool.run('hello', {
      secret: 'secret',
      algorithm: 'SHA-1',
      encoding: 'hex',
    });
    expect(sha1Res.error).toBeUndefined();
    expect(sha1Res.output).toBe('5112055c05f944f85755efc5cd8970e194e9f45b');
  });

  it('returns empty output for empty input', async () => {
    const result = await hmacGeneratorTool.run('', {
      secret: 'secret',
      algorithm: 'SHA-256',
      encoding: 'hex',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
