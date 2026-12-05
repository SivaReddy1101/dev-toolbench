import { describe, it, expect } from 'vitest';
import flexboxGrid from './flexbox-grid';
import { getDefaultOptions } from '../types';

describe('flexbox-grid', () => {
  it('generates flexbox CSS by default', () => {
    const opts = getDefaultOptions(flexboxGrid);
    const res = flexboxGrid.run('', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('display: flex;');
    expect(res.output).toContain('justify-content: center;');
    expect(res.output).toContain('.container > .item');
  });

  it('generates CSS Grid rules when layout is grid', () => {
    const opts = {
      ...getDefaultOptions(flexboxGrid),
      layout: 'grid',
      gridColumns: 'repeat(4, 1fr)',
      includeItem: false,
    };
    const res = flexboxGrid.run('.gallery', opts);
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('.gallery {');
    expect(res.output).toContain('display: grid;');
    expect(res.output).toContain('grid-template-columns: repeat(4, 1fr);');
    expect(res.output).not.toContain('.item');
  });

  it('returns an error when selector contains braces or gridColumns is empty', () => {
    const opts = getDefaultOptions(flexboxGrid);
    expect(flexboxGrid.run('.bad{selector}', opts).error).toBeTruthy();

    const gridOpts = { ...opts, layout: 'grid', gridColumns: '' };
    expect(flexboxGrid.run('', gridOpts).error).toBeTruthy();
  });
});
