import { describe, expect, it } from 'vitest';
import duplicateLineCountsTool from './duplicate-line-counts';

describe('duplicate-line-counts', () => {
  it('finds duplicate lines sorted by frequency', async () => {
    const input = 'apple\nbanana\napple\ncherry\nbanana\napple';
    const result = await duplicateLineCountsTool.run(input, {
      caseSensitive: true,
      onlyDuplicates: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('3× apple\n2× banana');
  });

  it('reports when no duplicates are found', async () => {
    const result = await duplicateLineCountsTool.run('one\ntwo\nthree', {
      caseSensitive: true,
      onlyDuplicates: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
    expect(result.info).toBe('No duplicate lines found.');
  });
});
