import { describe, it, expect } from 'vitest';
import cssUnitConverter from './css-unit-converter';
import { getDefaultOptions } from '../types';

describe('css-unit-converter', () => {
  it('converts px, rem, em, and pt accurately', () => {
    const opts = getDefaultOptions(cssUnitConverter);
    const res = cssUnitConverter.run('24px\n1.5rem\n12pt', opts);
    expect(res.error).toBeUndefined();
    const lines = res.output.split('\n');
    expect(lines[0]).toContain('24px | 1.5rem | 1.5em | 18pt');
    expect(lines[1]).toContain('24px | 1.5rem | 1.5em | 18pt');
    expect(lines[2]).toContain('16px | 1rem | 1em | 12pt');
  });

  it('respects custom rootFontSize', () => {
    const opts = { ...getDefaultOptions(cssUnitConverter), rootFontSize: 10 };
    const res = cssUnitConverter.run('25px', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('2.5rem');
    expect(res.output).toContain('2.5em');
  });

  it('returns an error on empty or invalid input', () => {
    const opts = getDefaultOptions(cssUnitConverter);
    expect(cssUnitConverter.run('', opts).error).toBeTruthy();
    expect(cssUnitConverter.run('16vw', opts).error).toBeTruthy();
  });
});
