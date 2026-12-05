import { describe, expect, it } from 'vitest';
import randomiserTool from './randomiser';

describe('randomiser', () => {
  it('shuffles input lines preserving all items', async () => {
    const result = await randomiserTool.run('apple\nbanana\ncherry\ndate', {
      mode: 'shuffle',
      count: 2,
      min: 1,
      max: 10,
    });

    expect(result.error).toBeUndefined();
    const out = result.output.split('\n').sort();
    expect(out).toEqual(['apple', 'banana', 'cherry', 'date']);
  });

  it('picks N unique items from input lines', async () => {
    const result = await randomiserTool.run('a\nb\nc\nd', {
      mode: 'pick',
      count: 2,
      min: 1,
      max: 10,
    });

    expect(result.error).toBeUndefined();
    const out = result.output.split('\n');
    expect(out).toHaveLength(2);
    expect(new Set(out).size).toBe(2);
    for (const item of out) {
      expect(['a', 'b', 'c', 'd']).toContain(item);
    }
  });

  it('generates random integers within [min, max]', async () => {
    const result = await randomiserTool.run('', {
      mode: 'numbers',
      count: 10,
      min: 5,
      max: 8,
    });

    expect(result.error).toBeUndefined();
    const nums = result.output.split('\n').map(Number);
    expect(nums).toHaveLength(10);
    for (const n of nums) {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(5);
      expect(n).toBeLessThanOrEqual(8);
    }
  });

  it('returns an error when min > max in numbers mode', async () => {
    const result = await randomiserTool.run('', {
      mode: 'numbers',
      count: 3,
      min: 20,
      max: 10,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Min must be less than or equal to Max.');
  });

  it('returns an error when picking more items than available', async () => {
    const result = await randomiserTool.run('one\ntwo', {
      mode: 'pick',
      count: 5,
      min: 1,
      max: 10,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Cannot pick 5 items/);
  });
});
