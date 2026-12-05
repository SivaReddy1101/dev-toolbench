import { describe, expect, it } from 'vitest';
import blake2Tool from './blake2';

describe('blake2', () => {
  it('computes BLAKE2b and BLAKE2s for "abc"', async () => {
    const b2b = await blake2Tool.run('abc', {
      variant: 'blake2b',
      uppercase: false,
    });
    expect(b2b.error).toBeUndefined();
    expect(b2b.output).toBe(
      'ba80a53f981c4d0d6a2797b69f12f6e94c212f14685ac4b74b12bb6fdbffa2d17d87c5392aab792dc252d5de4533cc9518d38aa8dbf1925ab92386edd4009923',
    );

    const b2s = await blake2Tool.run('abc', {
      variant: 'blake2s',
      uppercase: false,
    });
    expect(b2s.error).toBeUndefined();
    expect(b2s.output).toBe(
      '508c5e8c327c14e2e1a72ba34eeb452f37458b209ed63a294d999b4c86675982',
    );
  });

  it('computes both variants for empty input in uppercase', async () => {
    const res = await blake2Tool.run('', {
      variant: 'both',
      uppercase: true,
    });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain(
      'BLAKE2s: 69217A3079908094E11121D042354A7C1F55B6482CA1A51E1B250DFD1ED0EEF9',
    );
  });
});
