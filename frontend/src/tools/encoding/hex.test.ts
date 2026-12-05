import { describe, expect, it } from 'vitest';
import hexTool from './hex';

describe('hex-codec', () => {
  it('encodes UTF-8 text to spaced uppercase hex', async () => {
    const result = await hexTool.run('Hi!', {
      direction: 'encode',
      uppercase: true,
      spaced: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('48 69 21');
  });

  it('decodes hex back to UTF-8 text', async () => {
    const result = await hexTool.run('48 65 6c 6c 6f', {
      direction: 'decode',
      uppercase: false,
      spaced: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Hello');
  });

  it('returns an error for odd-length or invalid hex input', async () => {
    const result = await hexTool.run('486Z', {
      direction: 'decode',
      uppercase: false,
      spaced: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'Input must be even-length hexadecimal digits decoding to valid UTF-8.',
    );
  });
});
