import { describe, expect, it } from 'vitest';
import { analyseDuplicates } from './duplicate-finder';

const base = { split: 'newline' as const, caseSensitive: true, trim: true, ignoreEmpty: true, order: 'original' as const };

describe('duplicate-finder', () => {
  it('returns unique values and duplicates with counts at the same time', () => {
    const r = analyseDuplicates('apple\nbanana\napple\ncherry\napple\nbanana\n', base);
    expect(r.unique).toEqual(['apple', 'banana', 'cherry']);
    expect(r.duplicates.map((d) => [d.value, d.count])).toEqual([
      ['apple', 3],
      ['banana', 2],
    ]);
    expect(r.duplicates[0].positions).toEqual([1, 3, 5]);
    expect(r.extraCopies).toBe(3);
    expect(r.total).toBe(6);
  });

  it('can ignore case, split on commas and sort by count', () => {
    const r = analyseDuplicates('a, B, b, c, b, A', { ...base, split: 'comma', caseSensitive: false, order: 'count' });
    expect(r.duplicates.map((d) => [d.value, d.count])).toEqual([
      ['B', 3],
      ['a', 2],
    ]);
    expect(r.unique).toEqual(['B', 'a', 'c']);
  });

  it('handles empty input', () => {
    expect(analyseDuplicates('', base).total).toBe(0);
  });
});
