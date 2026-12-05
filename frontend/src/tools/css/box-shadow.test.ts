import { describe, it, expect } from 'vitest';
import boxShadow from './box-shadow';
import { getDefaultOptions } from '../types';

describe('box-shadow', () => {
  it('generates a box-shadow declaration with default options', () => {
    const opts = getDefaultOptions(boxShadow);
    const res = boxShadow.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('box-shadow: 0px 10px 25px -5px rgba(0, 0, 0, 0.25);');
  });

  it('supports inset, layered shadows, and selector wrapping', () => {
    const opts = { ...getDefaultOptions(boxShadow), inset: true, layered: true };
    const res = boxShadow.run('.card', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('.card {');
    expect(res.output).toContain('inset 0px 10px 25px -5px rgba(0, 0, 0, 0.25)');
  });

  it('returns an error when blur radius is negative or colour is empty', () => {
    const optsNegativeBlur = { ...getDefaultOptions(boxShadow), blur: -4 };
    expect(boxShadow.run('', optsNegativeBlur).error).toBeTruthy();

    const optsEmptyColor = { ...getDefaultOptions(boxShadow), color: '' };
    expect(boxShadow.run('', optsEmptyColor).error).toBeTruthy();
  });
});
