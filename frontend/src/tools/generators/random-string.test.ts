import { describe, expect, it } from 'vitest';
import randomStringTool from './random-string';

describe('random-string', () => {
  it('generates hex strings of specified length and count', async () => {
    const result = await randomStringTool.run('', {
      charset: 'hex',
      customCharset: '',
      length: 32,
      count: 4,
    });

    expect(result.error).toBeUndefined();
    const lines = result.output.split('\n');
    expect(lines).toHaveLength(4);
    for (const line of lines) {
      expect(line).toMatch(/^[0-9a-f]{32}$/);
    }
  });

  it('supports custom character sets', async () => {
    const result = await randomStringTool.run('', {
      charset: 'custom',
      customCharset: 'XY',
      length: 12,
      count: 2,
    });

    expect(result.error).toBeUndefined();
    const lines = result.output.split('\n');
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line).toMatch(/^[XY]{12}$/);
    }
  });

  it('returns an error when custom charset is empty', async () => {
    const result = await randomStringTool.run('', {
      charset: 'custom',
      customCharset: '',
      length: 10,
      count: 1,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Custom character set cannot be empty.');
  });
});
