import { describe, it, expect } from 'vitest';
import {
  DEFAULT_GRID,
  DEFAULT_LAYOUT,
  LAYOUT_PRESETS,
  areaTemplate,
  compressTracks,
  fitAreas,
  layoutCss,
  layoutHtml,
  layoutTailwind,
  type GridArea,
  type LayoutState,
} from '../../utils/css-layout';

const make = (p: Partial<LayoutState>): LayoutState => ({ ...DEFAULT_LAYOUT, ...p });

const A = (id: number, name: string, col: number, row: number, colSpan = 1, rowSpan = 1): GridArea => ({ id, name, col, row, colSpan, rowSpan });
const drawn = (areas: GridArea[], extra: Partial<typeof DEFAULT_GRID> = {}) =>
  make({ mode: 'grid', grid: { ...DEFAULT_GRID, placement: 'manual', colTracks: ['200px', '1fr'], rowTracks: ['auto', '1fr'], areas, ...extra } });

describe('drawn grid areas', () => {
  it('writes tracks and line-number areas', () => {
    const css = layoutCss(drawn([A(1, 'header', 1, 1, 2), A(2, 'side', 1, 2), A(3, 'main', 2, 2)]));
    expect(css).toContain('grid-template-columns: 200px 1fr;');
    expect(css).toContain('grid-template-rows: auto 1fr;');
    expect(css).toContain('.header {\n  grid-area: 1 / 1 / 2 / 3;\n}');
    expect(css).toContain('.main {\n  grid-area: 2 / 2 / 3 / 3;\n}');
    expect(css).not.toContain('grid-template-areas');
  });

  it('writes named areas when asked and possible', () => {
    const s = drawn([A(1, 'header', 1, 1, 2), A(2, 'side', 1, 2)], { useAreaNames: true });
    const css = layoutCss(s);
    expect(css).toContain('grid-template-areas: \n    "header header"\n    "side ."');
    expect(css).toContain('.header {\n  grid-area: header;\n}');
    expect(layoutHtml(s)).toBe('<div class="container">\n  <div class="header">header</div>\n  <div class="side">side</div>\n</div>');
  });

  it('falls back to line numbers when areas overlap or share a name', () => {
    expect(areaTemplate(drawn([A(1, 'a', 1, 1, 2), A(2, 'b', 2, 1)]).grid)).toBeNull();
    expect(areaTemplate(drawn([A(1, 'a', 1, 1), A(2, 'a', 2, 1)]).grid)).toBeNull();
    expect(layoutCss(drawn([A(1, 'a', 1, 1, 2), A(2, 'b', 2, 1)], { useAreaNames: true }))).toContain('grid-area: 1 / 2 / 2 / 3;');
  });

  it('compresses equal tracks and keeps areas inside a smaller grid', () => {
    expect(compressTracks(['1fr', '1fr', '1fr'])).toBe('repeat(3, 1fr)');
    expect(compressTracks(['1fr', '2fr'])).toBe('1fr 2fr');
    expect(fitAreas([A(1, 'a', 1, 1, 4, 2), A(2, 'b', 4, 1)], 3, 1)).toEqual([A(1, 'a', 1, 1, 3, 1)]);
  });
});

describe('Tailwind output', () => {
  it('flex container and items', () => {
    const tw = layoutTailwind(make({ itemCount: 2, flex: { ...DEFAULT_LAYOUT.flex, justifyContent: 'space-between', alignItems: 'center' }, items: { 0: { grow: 1, basis: '0%' } } }));
    expect(tw).toBe('<div class="flex flex-wrap justify-between items-center gap-4">\n  <div class="flex-1">1</div>\n  <div class="flex-1">2</div>\n</div>');
  });

  it('grid columns, odd gaps and drawn areas', () => {
    expect(layoutTailwind(make({ mode: 'grid', itemCount: 1, rowGap: 10, columnGap: 10 }))).toContain('class="grid grid-cols-3 gap-[10px]"');
    expect(layoutTailwind(make({ mode: 'grid', itemCount: 1, grid: { ...DEFAULT_GRID, columns: '240px 1fr' } }))).toContain('grid-cols-[240px_1fr]');
    expect(layoutTailwind(drawn([A(1, 'header', 1, 1, 2)]))).toContain('<div class="col-start-1 col-span-2 row-start-1 row-span-1">header</div>');
  });
});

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
  it('gap in other units', () => {
    expect(layoutCss(make({ gapUnit: 'rem', rowGap: 1, columnGap: 1 }))).toContain('gap: 1rem;');
    expect(layoutCss(make({ gapUnit: '%', rowGap: 0, columnGap: 2 }))).toContain('gap: 0 2%;');
  });

  it('all-items rule, with single items written on top of it', () => {
    const css = layoutCss(make({ items: { 0: { grow: 1, basis: '0%' }, 2: { grow: 2 }, 3: { order: -1 } } }));
    expect(css).toContain('.container > .item {\n  flex: 1 1 0%;\n}');
    expect(css).toContain('.container > :nth-child(2) {\n  flex: 2 1 0%;\n}');
    expect(css).toContain('.container > :nth-child(3) {\n  order: -1;\n}');
    const grid = layoutCss(make({ mode: 'grid', items: { 0: { colSpan: 2 }, 1: { colSpan: 2 } } }));
    expect(grid).toContain('.container > .item {\n  grid-column: span 2;');
    expect(grid).not.toContain(':nth-child(1)');
  });
});
