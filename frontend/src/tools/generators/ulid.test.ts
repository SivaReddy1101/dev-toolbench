import { describe, expect, it } from 'vitest';
import ulidTool from './ulid';

describe('ulid-generator', () => {
  it('generates valid monotonic Crockford Base32 ULIDs', async () => {
    const result = await ulidTool.run('', {
      count: 5,
      lowercase: false,
    });

    expect(result.error).toBeUndefined();
    const lines = result.output.split('\n');
    expect(lines).toHaveLength(5);

    for (let i = 0; i < lines.length; i++) {
      expect(lines[i]).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
      if (i > 0) {
        expect(lines[i] > lines[i - 1]).toBe(true);
      }
    }
  });

  it('supports lowercase output', async () => {
    const result = await ulidTool.run('', {
      count: 2,
      lowercase: true,
    });

    expect(result.error).toBeUndefined();
    const lines = result.output.split('\n');
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line).toMatch(/^[0-9a-hjkmnp-tv-z]{26}$/);
    }
  });

  it('returns an error when count is out of range', async () => {
    const result = await ulidTool.run('', {
      count: 0,
      lowercase: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Count must be a whole number between 1 and 100.');
  });
});
