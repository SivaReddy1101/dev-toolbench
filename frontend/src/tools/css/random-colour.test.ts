import { describe, it, expect } from 'vitest';
import randomColour from './random-colour';
import { getDefaultOptions } from '../types';

describe('random-colour', () => {
  it('generates the requested number of harmonious colours in HEX, RGB, and HSL', () => {
    const opts = { ...getDefaultOptions(randomColour), count: 4, harmony: 'triadic' };
    const res = randomColour.run('', opts);
    expect(res.error).toBeUndefined();
    const lines = res.output.split('\n');
    expect(lines).toHaveLength(4);
    for (const line of lines) {
      expect(line).toMatch(/#[0-9A-F]{6}/);
      expect(line).toContain('rgb(');
      expect(line).toContain('hsl(');
    }
  });

  it('returns an error when count is out of bounds', () => {
    const opts = { ...getDefaultOptions(randomColour), count: 0 };
    expect(randomColour.run('', opts).error).toBeTruthy();

    const optsTooHigh = { ...getDefaultOptions(randomColour), count: 25 };
    expect(randomColour.run('', optsTooHigh).error).toBeTruthy();
  });
});
