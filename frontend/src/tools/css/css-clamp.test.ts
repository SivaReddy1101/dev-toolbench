import { describe, it, expect } from 'vitest';
import cssClamp from './css-clamp';
import { getDefaultOptions } from '../types';

describe('css-clamp', () => {
  it('calculates fluid clamp() expression in rem by default', () => {
    const opts = getDefaultOptions(cssClamp);
    const res = cssClamp.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('font-size: clamp(1rem,');
    expect(res.output).toContain('2rem);');
    expect(res.output).toContain('vw');
  });

  it('supports px output unit and custom CSS property', () => {
    const opts = {
      ...getDefaultOptions(cssClamp),
      minFontPx: 16,
      maxFontPx: 32,
      minViewportPx: 400,
      maxViewportPx: 1200,
      unit: 'px',
    };
    const res = cssClamp.run('padding-inline', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('padding-inline: clamp(16px, 8px + 2vw, 32px);');
  });

  it('returns an error when minViewportPx >= maxViewportPx or minFontPx > maxFontPx', () => {
    const badViewport = { ...getDefaultOptions(cssClamp), minViewportPx: 1280, maxViewportPx: 320 };
    expect(cssClamp.run('', badViewport).error).toBeTruthy();

    const badFont = { ...getDefaultOptions(cssClamp), minFontPx: 40, maxFontPx: 16 };
    expect(cssClamp.run('', badFont).error).toBeTruthy();
  });
});
