import { describe, it, expect } from 'vitest';
import { DEFAULT_LAYOUT, LAYOUT_PRESETS, layoutCss, layoutHtml, type LayoutState } from '../../utils/css-layout';

const make = (p: Partial<LayoutState>): LayoutState => ({ ...DEFAULT_LAYOUT, ...p });

describe('flexbox & grid playground CSS', () => {
  it('flex mode writes only flex properties', () => {
    const css = layoutCss(make({ flex: { ...DEFAULT_LAYOUT.flex, justifyContent: 'center' } }));
    expect(css).toContain('display: flex;');
    expect(css).toContain('justify-content: center;');
    expect(css).toContain('gap: 16px;');
    expect(css).not.toContain('grid-template');
  });

  it('grid mode writes only grid properties', () => {
    const css = layoutCss(make({ mode: 'grid', selector: '.gallery', grid: { ...DEFAULT_LAYOUT.grid, columns: 'repeat(4, 1fr)' } }));
    expect(css).toContain('.gallery {');
    expect(css).toContain('display: grid;');
    expect(css).toContain('grid-template-columns: repeat(4, 1fr);');
    expect(css).not.toMatch(/flex-(direction|wrap)/);
  });

  it('align-content is left out when flex items do not wrap', () => {
    const css = layoutCss(make({ flex: { ...DEFAULT_LAYOUT.flex, wrap: 'nowrap', alignContent: 'center' } }));
    expect(css).not.toContain('align-content');
  });

  it('different gaps and per-item rules', () => {
    const css = layoutCss(make({ mode: 'grid', rowGap: 8, columnGap: 24, items: { 1: { colSpan: 2 }, 3: { justifySelf: 'center' } } }));
    expect(css).toContain('gap: 8px 24px;');
    expect(css).toContain('.container > :nth-child(1) {\n  grid-column: span 2;');
    expect(css).toContain('justify-self: center;');
    const flex = layoutCss(make({ items: { 2: { grow: 1 } } }));
    expect(flex).toContain('flex: 1 1 auto;');
  });

  it('HTML matches the item count and class', () => {
    expect(layoutHtml(make({ selector: '.cards', itemCount: 3 }))).toBe('<div class="cards">\n  <div class="item">1</div>\n  <div class="item">2</div>\n  <div class="item">3</div>\n</div>');
  });

  it('every preset produces CSS', () => {
    for (const p of LAYOUT_PRESETS) expect(layoutCss({ ...DEFAULT_LAYOUT, ...p.state } as LayoutState)).toMatch(/display: (flex|grid);/);
  });
});
