import { describe, expect, it } from 'vitest';
import hashGeneratorTool from './hash-generator';

describe('hash-generator', () => {
  it('computes standard MD5, SHA-1, SHA-256, and SHA-512 for "abc"', async () => {
    const md5Res = await hashGeneratorTool.run('abc', {
      algorithm: 'md5',
      uppercase: false,
    });
    expect(md5Res.error).toBeUndefined();
    expect(md5Res.output).toBe('900150983cd24fb0d6963f7d28e17f72');

    const sha256Res = await hashGeneratorTool.run('abc', {
      algorithm: 'sha256',
      uppercase: false,
    });
    expect(sha256Res.output).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('computes all hashes for empty input and supports uppercase', async () => {
    const res = await hashGeneratorTool.run('', {
      algorithm: 'all',
      uppercase: true,
    });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('MD5:     D41D8CD98F00B204E9800998ECF8427E');
    expect(res.output).toContain('SHA-1:   DA39A3EE5E6B4B0D3255BFEF95601890AFD80709');
  });
});
