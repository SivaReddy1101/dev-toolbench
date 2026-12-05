import { describe, it, expect } from 'vitest';
import colourConverter from './colour-converter';
import { getDefaultOptions } from '../types';

describe('colour-converter', () => {
  it('converts a single hex colour to RGB, HSL, and CMYK', () => {
    const opts = getDefaultOptions(colourConverter);
    const res = colourConverter.run('#ff0000', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('HEX:  #FF0000');
    expect(res.output).toContain('RGB:  rgb(255, 0, 0)');
    expect(res.output).toContain('HSL:  hsl(0, 100%, 50%)');
    expect(res.output).toContain('CMYK: cmyk(0%, 100%, 100%, 0%)');
  });

  it('computes WCAG contrast ratio when two colours are provided', () => {
    const opts = getDefaultOptions(colourConverter);
    const res = colourConverter.run('rgb(0, 0, 0), #ffffff', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Contrast Ratio: 21.00:1');
    expect(res.output).toContain('AAA Normal Text (>= 7.0:1): PASS');
  });

  it('returns an error on empty or invalid colour input', () => {
    const opts = getDefaultOptions(colourConverter);
    expect(colourConverter.run('', opts).error).toBeTruthy();
    expect(colourConverter.run('rgb(300, 0, 0)', opts).error).toBeTruthy();
  });
});
