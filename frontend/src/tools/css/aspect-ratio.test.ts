import { describe, it, expect } from 'vitest';
import aspectRatio from './aspect-ratio';
import { getDefaultOptions } from '../types';

describe('aspect-ratio', () => {
  it('simplifies 1920x1080 to 16:9 and computes target dimensions', () => {
    const opts = { ...getDefaultOptions(aspectRatio), targetWidth: 1280, targetHeight: 1440 };
    const res = aspectRatio.run('1920x1080', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Simplified Ratio: 16:9');
    expect(res.output).toContain('CSS: aspect-ratio: 16 / 9;');
    expect(res.output).toContain('At width 1280: 1280 x 720');
    expect(res.output).toContain('At height 1440: 2560 x 1440');
  });

  it('returns an error for empty, invalid, or zero dimensions', () => {
    const opts = getDefaultOptions(aspectRatio);
    expect(aspectRatio.run('', opts).error).toBeTruthy();
    expect(aspectRatio.run('0x1080', opts).error).toBeTruthy();
    expect(aspectRatio.run('invalid', opts).error).toBeTruthy();
  });
});
