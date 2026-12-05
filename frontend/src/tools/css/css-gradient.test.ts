import { describe, it, expect } from 'vitest';
import cssGradient from './css-gradient';
import { getDefaultOptions } from '../types';

describe('css-gradient', () => {
  it('generates a linear gradient with default options', () => {
    const opts = getDefaultOptions(cssGradient);
    const res = cssGradient.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('background-color: #6366f1;');
    expect(res.output).toContain('background: linear-gradient(135deg, #6366f1 0%, #ec4899 100%);');
  });

  it('generates a radial gradient from input colours', () => {
    const opts = { ...getDefaultOptions(cssGradient), type: 'radial', shape: 'ellipse', includeFallback: false };
    const res = cssGradient.run('#ff0000, #00ff00, #0000ff', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('background: radial-gradient(ellipse, #ff0000 0%, #00ff00 50%, #0000ff 100%);');
  });

  it('returns an error for invalid angle or fewer than 2 input colours', () => {
    const opts = { ...getDefaultOptions(cssGradient), angle: 400 };
    expect(cssGradient.run('', opts).error).toBeTruthy();

    const defaultOpts = getDefaultOptions(cssGradient);
    expect(cssGradient.run('#ff0000', defaultOpts).error).toBeTruthy();
  });
});
