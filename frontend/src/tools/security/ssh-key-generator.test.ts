import { describe, expect, it } from 'vitest';
import sshKeyGeneratorTool from './ssh-key-generator';

describe('ssh-key-generator', () => {
  it('generates an ECDSA P-256 SSH public key and PKCS8 private key', async () => {
    const res = await sshKeyGeneratorTool.run('', {
      algorithm: 'ECDSA-P256',
      comment: 'test@example.com',
    });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('ecdsa-sha2-nistp256 ');
    expect(res.output).toContain(' test@example.com');
    expect(res.output).toContain('-----BEGIN PRIVATE KEY-----');
  });

  it('generates an Ed25519 SSH public key and PKCS8 private key (or reports unsupported cleanly)', async () => {
    const res = await sshKeyGeneratorTool.run('', {
      algorithm: 'Ed25519',
      comment: '',
    });

    if (res.error) {
      expect(res.output).toBe('');
      expect(res.error).toMatch(/Failed to generate Ed25519/);
    } else {
      expect(res.output).toContain('ssh-ed25519 ');
      expect(res.output).toContain('-----BEGIN PRIVATE KEY-----');
    }
  });
});
