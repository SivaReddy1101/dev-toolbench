import { describe, expect, it } from 'vitest';
import totpGeneratorTool from './totp-generator';

describe('totp-generator', () => {
  it('matches RFC 6238 SHA1 and SHA256 test vectors at timestamp 59', async () => {
    // Secret "12345678901234567890" in Base32
    const sha1Secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    const sha1Res = await totpGeneratorTool.run(sha1Secret, {
      digits: '8',
      period: 30,
      algorithm: 'SHA1',
      timestamp: '59',
    });

    expect(sha1Res.error).toBeUndefined();
    expect(sha1Res.output).toBe('94287082');

    // Secret "12345678901234567890123456789012" in Base32
    const sha256Secret =
      'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA====';
    const sha256Res = await totpGeneratorTool.run(sha256Secret, {
      digits: '8',
      period: 30,
      algorithm: 'SHA256',
      timestamp: '59',
    });

    expect(sha256Res.error).toBeUndefined();
    expect(sha256Res.output).toBe('46119246');
  });

  it('returns an error on invalid Base32 secret', async () => {
    const res = await totpGeneratorTool.run('INVALID!SECRET*19', {
      digits: '6',
      period: 30,
      algorithm: 'SHA1',
      timestamp: '',
    });

    expect(res.output).toBe('');
    expect(res.error).toMatch(/Invalid Base32 character/);
  });
});
