import { describe, expect, it } from 'vitest';
import { hexToHsl } from './colour';
import { randomColours } from './random-colours';

describe('random colours', () => {
  it('makes the requested number of hex colours, capped at 20', () => {
    expect(randomColours(4, 'triadic', 'vibrant')).toHaveLength(4);
    expect(randomColours(99, 'random', 'any')).toHaveLength(20);
    for (const c of randomColours(6, 'analogous', 'pastel')) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('gives different colours each time', () => {
    const sets = new Set(Array.from({ length: 10 }, () => randomColours(5, 'analogous', 'vibrant').join()));
    expect(sets.size).toBe(10);
  });

  it('one-hue sets go from dark to light', () => {
    const ls = randomColours(5, 'monochromatic', 'vibrant').map((c) => hexToHsl(c).l);
    expect([...ls].sort((a, b) => a - b)).toEqual(ls);
  });
});
