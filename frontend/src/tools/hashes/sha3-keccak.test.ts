import { describe, expect, it } from 'vitest';
import sha3KeccakTool from './sha3-keccak';

describe('sha3-keccak', () => {
  it('computes NIST SHA3-256 and Keccak-256 for empty input', async () => {
    const sha3 = await sha3KeccakTool.run('', {
      algorithm: 'sha3-256',
      uppercase: false,
    });
    expect(sha3.error).toBeUndefined();
    expect(sha3.output).toBe(
      'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a',
    );

    const keccak = await sha3KeccakTool.run('', {
      algorithm: 'keccak-256',
      uppercase: false,
    });
    expect(keccak.error).toBeUndefined();
    expect(keccak.output).toBe(
      'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470',
    );
  });

  it('computes all three digests with uppercase option', async () => {
    const res = await sha3KeccakTool.run('abc', {
      algorithm: 'all',
      uppercase: true,
    });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('SHA3-256:');
    expect(res.output).toContain('SHA3-512:');
    expect(res.output).toContain('KECCAK-256:'.replace('KECCAK', 'Keccak'));
    expect(res.output).toContain(
      '3A985DA74FE225B2045C172D6BD390BD855F086E3E9D525B46BFE24511431532',
    );
  });
});
