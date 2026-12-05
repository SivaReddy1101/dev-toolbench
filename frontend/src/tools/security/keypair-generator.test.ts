import { describe, expect, it } from 'vitest';
import keypairGeneratorTool from './keypair-generator';

describe('keypair-generator', () => {
  it('generates ECDSA P-256 SPKI and PKCS8 PEM keys', async () => {
    const res = await keypairGeneratorTool.run('', { algorithm: 'ECDSA-P256' });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('-----BEGIN PUBLIC KEY-----');
    expect(res.output).toContain('-----END PUBLIC KEY-----');
    expect(res.output).toContain('-----BEGIN PRIVATE KEY-----');
    expect(res.output).toContain('-----END PRIVATE KEY-----');
  });

  it('generates RSA-2048 SPKI and PKCS8 PEM keys', async () => {
    const res = await keypairGeneratorTool.run('', { algorithm: 'RSA-2048' });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('-----BEGIN PUBLIC KEY-----');
    expect(res.output).toContain('-----BEGIN PRIVATE KEY-----');
  });

  it('falls back to ECDSA-P256 for unknown algorithm option', async () => {
    const res = await keypairGeneratorTool.run('', { algorithm: 'UNKNOWN' });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('-----BEGIN PUBLIC KEY-----');
  });
});
