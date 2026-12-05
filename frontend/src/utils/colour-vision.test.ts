import { describe, expect, it } from 'vitest';
import { clashes, difference, simulateHex } from './colour-vision';

describe('colour vision', () => {
  it('simulates each vision type', () => {
    expect(simulateHex('#ff0000', 'normal')).toBe('#ff0000');
    expect(simulateHex('#ff0000', 'achroma')).toBe('#7f7f7f');
    expect(simulateHex('#ffffff', 'deutan')).toBe('#ffffff');
    expect(simulateHex('#ff0000', 'protan')).not.toBe('#ff0000');
  });

  it('warns when red and green look alike without red or green cones', () => {
    const found = clashes(['#d33a2c', '#3f8f2f', '#2563eb']);
    expect(found.some((c) => c.vision === 'deutan' && c.a === 0 && c.b === 1)).toBe(true);
    expect(found.some((c) => c.a === 0 && c.b === 2 && c.vision === 'deutan')).toBe(false);
  });

  it('does not flag colours that differ in lightness', () => {
    expect(clashes(['#111111', '#eeeeee'])).toEqual([]);
    expect(difference('#000000', '#ffffff')).toBeGreaterThan(90);
  });
});
