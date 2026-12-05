import { describe, expect, it } from 'vitest';
import unicodeEscapeTool from './unicode-escape';

describe('unicode-escape', () => {
  it('escapes non-ASCII and astral characters', async () => {
    const result = await unicodeEscapeTool.run('Hi 世界 😀', {
      direction: 'escape',
      asciiOnly: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Hi \\u4e16\\u754c \\u{1f600}');
  });

  it('unescapes \\uXXXX and \\u{XXXXX} sequences', async () => {
    const result = await unicodeEscapeTool.run('Hi \\u4e16\\u754c \\u{1f600}', {
      direction: 'unescape',
      asciiOnly: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Hi 世界 😀');
  });

  it('returns an error for out-of-range braced code points', async () => {
    const result = await unicodeEscapeTool.run('\\u{110000}', {
      direction: 'unescape',
      asciiOnly: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Input contains an out-of-range Unicode escape sequence.');
  });
});
