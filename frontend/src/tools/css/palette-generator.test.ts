import { describe, it, expect } from 'vitest';
import paletteGenerator from './palette-generator';
import { getDefaultOptions } from '../types';

describe('palette-generator', () => {
  it('generates complementary, analogous, triadic, and 10-step tint/shade palette', () => {
    const opts = getDefaultOptions(paletteGenerator);
    const res = paletteGenerator.run('#3b82f6', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Base Colour: #3B82F6');
    expect(res.output).toContain('Complementary:');
    expect(res.output).toContain('Analogous:');
    expect(res.output).toContain('Triadic:');
    expect(res.output).toContain('50:');
    expect(res.output).toContain('500: #3B82F6');
    expect(res.output).toContain('900:');
  });

  it('outputs CSS custom properties when format is css', () => {
    const opts = { ...getDefaultOptions(paletteGenerator), format: 'css' };
    const res = paletteGenerator.run('00f', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain(':root {');
    expect(res.output).toContain('--color-500: #0000FF;');
  });

  it('returns an error for empty or invalid hex colour', () => {
    const opts = getDefaultOptions(paletteGenerator);
    expect(paletteGenerator.run('', opts).error).toBeTruthy();
    expect(paletteGenerator.run('#zzzzzz', opts).error).toBeTruthy();
  });
});
