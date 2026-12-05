import { describe, expect, it } from 'vitest';
import { contrast, hexToHsl, hslToHex, normHex, textOn } from './colour';
import { DEFAULT_GRADIENT, colourAt, gradientCss, gradientDeclarations, gradientTailwind, parseGradient, randomGradient, type Gradient } from './gradient';
import { exportColours, generatePalette, harmony, scale } from './palette';

const seq = (vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe('colour helpers', () => {
  it('converts and compares', () => {
    expect(normHex('ABC')).toBe('#aabbcc');
    expect(normHex('nope')).toBeNull();
    expect(contrast(hslToHex(hexToHsl('#3b82f6')), '#3b82f6')).toBeLessThan(1.02); // round trip within HSL rounding
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(textOn('#ffff00')).toBe('#111111');
    expect(textOn('#1e3a8a')).toBe('#ffffff');
  });
});

describe('gradient editor model', () => {
  it('builds every type, and each setting changes the CSS', () => {
    expect(gradientCss(DEFAULT_GRADIENT)).toBe('linear-gradient(135deg, #6366f1 0%, #ec4899 100%)');
    const radial: Gradient = { ...DEFAULT_GRADIENT, type: 'radial' };
    expect(gradientCss(radial)).toBe('radial-gradient(circle, #6366f1 0%, #ec4899 100%)');
    // shape and centre matter for radial (the old tool's "Radial Shape" had no visible effect)
    expect(gradientCss({ ...radial, shape: 'ellipse', x: 20, y: 80 })).toBe('radial-gradient(ellipse at 20% 80%, #6366f1 0%, #ec4899 100%)');
    expect(gradientCss({ ...DEFAULT_GRADIENT, type: 'conic', angle: 90 })).toBe('conic-gradient(from 90deg, #6366f1 0%, #ec4899 100%)');
    expect(gradientCss({ ...DEFAULT_GRADIENT, repeating: true })).toMatch(/^repeating-linear-gradient/);
    expect(gradientDeclarations(DEFAULT_GRADIENT)).toBe('background-color: #6366f1;\nbackground-image: linear-gradient(135deg, #6366f1 0%, #ec4899 100%);');
    expect(gradientTailwind(DEFAULT_GRADIENT)).toBe('bg-[linear-gradient(135deg,#6366f1_0%,#ec4899_100%)]');
  });

  it('sorts stops and finds the colour between them', () => {
    const g: Gradient = { ...DEFAULT_GRADIENT, stops: [{ id: 1, colour: '#ffffff', pos: 100 }, { id: 2, colour: '#000000', pos: 0 }] };
    expect(gradientCss(g)).toBe('linear-gradient(135deg, #000000 0%, #ffffff 100%)');
    expect(colourAt(g, 50)).toBe('#808080');
  });

  it('reads pasted gradients back', () => {
    const a = parseGradient('background: linear-gradient(to right, red, #00f 80%);')!;
    expect(a.angle).toBe(90);
    expect(a.stops.map((s) => [s.colour, s.pos])).toEqual([['#ff0000', 0], ['#0000ff', 80]]);
    const b = parseGradient('radial-gradient(circle at 30% 70%, rgb(255, 0, 0) 10%, hsl(240, 100%, 50%) 90%)')!;
    expect(b).toMatchObject({ type: 'radial', shape: 'circle', x: 30, y: 70 });
    expect(b.stops[1].colour).toBe('#0000ff');
    const round = parseGradient(gradientCss({ ...DEFAULT_GRADIENT, type: 'conic', angle: 45, x: 10, y: 20 }))!;
    expect(gradientCss(round)).toBe('conic-gradient(from 45deg at 10% 20%, #6366f1 0%, #ec4899 100%)');
    expect(parseGradient('url(x.png)')).toBeNull();
  });

  it('random gradients have 2–3 valid stops from 0 to 100', () => {
    const g = randomGradient(seq([0.1, 0.5, 0.9, 0.3]));
    expect(g.stops.length).toBeGreaterThanOrEqual(2);
    expect(g.stops[0].pos).toBe(0);
    expect(g.stops[g.stops.length - 1].pos).toBe(100);
    g.stops.forEach((s) => expect(s.colour).toMatch(/^#[0-9a-f]{6}$/));
  });
});

describe('palette model', () => {
  it('harmonies and scale', () => {
    expect(harmony('#ff0000', 'complementary')).toEqual(['#ff0000', '#00ffff']);
    expect(harmony('#ff0000', 'triadic')).toHaveLength(3);
    expect(harmony('#3b82f6', 'monochrome')).toHaveLength(5);
    const sc = scale('#3b82f6');
    expect(sc.map((s) => s.step)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
    expect(sc[5].hex).toBe('#3b82f6');
    expect(contrast(sc[0].hex, '#ffffff')).toBeLessThan(1.2);
    expect(contrast(sc[10].hex, '#ffffff')).toBeGreaterThan(10);
  });

  it('generate keeps locked colours and replaces the rest', () => {
    const slots = [{ hex: '#123456', locked: true }, { hex: '#000000', locked: false }, { hex: '#111111', locked: false }];
    const next = generatePalette(slots, 'analogous', seq([0.2, 0.6, 0.4]));
    expect(next[0]).toEqual(slots[0]);
    expect(next[1].hex).not.toBe('#000000');
    next.forEach((s) => expect(s.hex).toMatch(/^#[0-9a-f]{6}$/));
  });

  it('palettes vary from press to press (not a fixed set)', () => {
    const empty = Array.from({ length: 5 }, () => ({ hex: '#000000', locked: false }));
    const seen = new Set<string>();
    const hues = new Set<number>();
    for (let i = 0; i < 30; i++) {
      const p = generatePalette(empty, 'surprise');
      seen.add(p.map((s) => s.hex).join());
      hues.add(Math.floor(hexToHsl(p[2].hex).h / 30));
    }
    expect(seen.size).toBe(30);
    expect(hues.size).toBeGreaterThanOrEqual(6); // middle colours land all around the colour wheel
  });

  it('exports', () => {
    const e = [{ name: 'brand-500', hex: '#3b82f6' }, { name: 'accent', hex: '#ec4899' }];
    expect(exportColours(e, 'css')).toBe(':root {\n  --brand-500: #3b82f6;\n  --accent: #ec4899;\n}');
    expect(exportColours(e, 'scss')).toBe('$brand-500: #3b82f6;\n$accent: #ec4899;');
    expect(JSON.parse(exportColours(e, 'json'))).toEqual({ 'brand-500': '#3b82f6', accent: '#ec4899' });
    expect(exportColours(e, 'tailwind')).toContain("'brand': {");
  });
});
