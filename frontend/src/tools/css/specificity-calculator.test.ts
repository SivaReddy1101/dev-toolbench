import { describe, it, expect } from 'vitest';
import specificityCalculator from './specificity-calculator';
import { getDefaultOptions } from '../types';

describe('specificity-calculator', () => {
  it('calculates (ID, Class, Element) specificity accurately', () => {
    const opts = getDefaultOptions(specificityCalculator);
    const res = specificityCalculator.run('#nav .item > a:hover::before\ndiv > p', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Specificity: (1, 2, 2)');
    expect(res.output).toContain('Specificity: (0, 0, 2)');
  });

  it('handles :where() as zero specificity and :not() with inner specificity', () => {
    const opts = getDefaultOptions(specificityCalculator);
    const res = specificityCalculator.run(':where(#app) .btn:not(.disabled)', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Specificity: (0, 2, 0)');
  });

  it('returns an error for empty input or unbalanced delimiters', () => {
    const opts = getDefaultOptions(specificityCalculator);
    expect(specificityCalculator.run('', opts).error).toBeTruthy();
    expect(specificityCalculator.run('div[data-id="1"', opts).error).toBeTruthy();
  });
});
