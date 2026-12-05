import { describe, expect, it } from 'vitest';
import textBinaryTool from './text-binary';

describe('text-binary', () => {
  it('encodes text to 8-bit binary', async () => {
    const result = await textBinaryTool.run('Hi', {
      direction: 'encode',
      spaced: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('01001000 01101001');
  });

  it('decodes 8-bit binary back to text', async () => {
    const result = await textBinaryTool.run('01001000 01101001', {
      direction: 'decode',
      spaced: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Hi');
  });

  it('returns an error for invalid binary length or characters', async () => {
    const result = await textBinaryTool.run('0100100 2', {
      direction: 'decode',
      spaced: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'Input must be groups of 8 binary digits (0/1) decoding to valid UTF-8.',
    );
  });
});
