import { describe, expect, it } from 'vitest';
import passwordGeneratorTool from './password-generator';

describe('password-generator', () => {
  it('generates passwords of requested length and count with entropy info', async () => {
    const result = await passwordGeneratorTool.run('', {
      length: 20,
      count: 3,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: false,
    });

    expect(result.error).toBeUndefined();
    const lines = result.output.split('\n');
    expect(lines).toHaveLength(3);
    for (const pw of lines) {
      expect(pw).toHaveLength(20);
    }
    expect(result.info).toContain('bits entropy');
  });

  it('excludes ambiguous characters when excludeAmbiguous is true', async () => {
    const result = await passwordGeneratorTool.run('', {
      length: 64,
      count: 5,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: false,
      excludeAmbiguous: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).not.toMatch(/[0O1lI]/);
  });

  it('returns an error when no character set is enabled', async () => {
    const result = await passwordGeneratorTool.run('', {
      length: 16,
      count: 1,
      uppercase: false,
      lowercase: false,
      numbers: false,
      symbols: false,
      excludeAmbiguous: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Select at least one character set.');
  });
});
