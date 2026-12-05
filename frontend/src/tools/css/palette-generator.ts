import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number;
  s: number;
  l: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function parseHex(input: string): RGB | null {
  const match = input.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex({ h, s, l }: HSL): string {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return rgbToHex({ r: v, g: v, b: v });
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;

  return rgbToHex({
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  });
}

function mixRgb(a: RGB, b: RGB, weight: number): RGB {
  return {
    r: a.r + (b.r - a.r) * weight,
    g: a.g + (b.g - a.g) * weight,
    b: a.b + (b.b - a.b) * weight,
  };
}

const SCALE_LABELS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const WHITE: RGB = { r: 255, g: 255, b: 255 };
const BLACK: RGB = { r: 0, g: 0, b: 0 };

const paletteGenerator: TextToolDefinition = {
  id: 'palette-generator',
  name: 'Colour Palette Generator',
  category: 'CSS & Colour',
  description: 'Generate complementary, analogous, triadic, and 10-step tint/shade palettes from a base hex colour.',
  keywords: ['Colour Palette from One Colour', 'colour palette generator', 'palette', 'colour', 'color', 'complementary', 'analogous', 'triadic', 'tints', 'shades'],
  kind: 'text',
  inputLabel: 'Base Hex Colour',
  inputPlaceholder: '#3b82f6',
  outputLabel: 'Generated Palette',
  options: [
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'text',
      choices: [
        { value: 'text', label: 'Readable Summary' },
        { value: 'css', label: 'CSS Custom Properties' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '', error: 'Please enter a base hex colour (e.g. #3b82f6).' };
      }

      const rgb = parseHex(trimmed);
      if (!rgb) {
        return { output: '', error: `Invalid hex colour "${trimmed}". Expected #RGB or #RRGGBB.` };
      }

      const baseHex = rgbToHex(rgb);
      const hsl = rgbToHsl(rgb);

      const complementary = [
        baseHex,
        hslToHex({ h: hsl.h + 180, s: hsl.s, l: hsl.l }),
      ];

      const analogous = [
        hslToHex({ h: hsl.h - 30, s: hsl.s, l: hsl.l }),
        baseHex,
        hslToHex({ h: hsl.h + 30, s: hsl.s, l: hsl.l }),
      ];

      const triadic = [
        baseHex,
        hslToHex({ h: hsl.h + 120, s: hsl.s, l: hsl.l }),
        hslToHex({ h: hsl.h + 240, s: hsl.s, l: hsl.l }),
      ];

      // 10-step tint/shade scale (50..400 tints toward white, 500 base, 600..900 shades toward black)
      const scale: Array<{ step: number; hex: string }> = SCALE_LABELS.map((step) => {
        if (step < 500) {
          const weight = (500 - step) / 500;
          return { step, hex: rgbToHex(mixRgb(rgb, WHITE, weight * 0.9)) };
        }
        if (step === 500) {
          return { step, hex: baseHex };
        }
        const weight = (step - 500) / 500;
        return { step, hex: rgbToHex(mixRgb(rgb, BLACK, weight * 0.85)) };
      });

      const format = String(options.format ?? 'text');
      if (format === 'css') {
        const lines: string[] = [
          ':root {',
          `  /* Harmonies for ${baseHex} */`,
          `  --color-base: ${baseHex};`,
          `  --color-complementary: ${complementary[1]};`,
          `  --color-analogous-1: ${analogous[0]};`,
          `  --color-analogous-2: ${analogous[2]};`,
          `  --color-triadic-1: ${triadic[1]};`,
          `  --color-triadic-2: ${triadic[2]};`,
          '',
          '  /* 10-Step Tint/Shade Scale */',
          ...scale.map((s) => `  --color-${s.step}: ${s.hex};`),
          '}',
        ];
        return { output: lines.join('\n'), info: `Generated CSS palette for ${baseHex}` };
      }

      const lines: string[] = [
        `Base Colour: ${baseHex} (hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%))`,
        '',
        `Complementary: ${complementary.join('  |  ')}`,
        `Analogous:     ${analogous.join('  |  ')}`,
        `Triadic:       ${triadic.join('  |  ')}`,
        '',
        '10-Step Tint / Shade Scale:',
        ...scale.map((s) => `  ${String(s.step).padStart(3, ' ')}: ${s.hex}`),
      ];

      return {
        output: lines.join('\n'),
        info: `Palette generated from ${baseHex}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate colour palette.',
      };
    }
  },
};

export default paletteGenerator;
