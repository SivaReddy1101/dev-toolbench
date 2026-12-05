// Model behind the colour palette generator: harmonies, a 50–950 scale, random palettes with locks, exports.
import { hexToHsl, hslToHex, mixHex, randInt } from './colour';

export type Harmony = 'analogous' | 'complementary' | 'split' | 'triadic' | 'tetradic' | 'monochrome';

export const HARMONIES: { id: Harmony; label: string; hint: string }[] = [
  { id: 'analogous', label: 'Analogous', hint: 'Neighbours on the colour wheel: calm and natural' },
  { id: 'complementary', label: 'Complementary', hint: 'Opposites: strong contrast for accents' },
  { id: 'split', label: 'Split complementary', hint: 'One colour and the two beside its opposite' },
  { id: 'triadic', label: 'Triadic', hint: 'Three evenly spaced hues: lively but balanced' },
  { id: 'tetradic', label: 'Tetradic', hint: 'Two complementary pairs: rich, use one as the main colour' },
  { id: 'monochrome', label: 'Monochrome', hint: 'One hue in lighter and darker versions' },
];

/** Hue offsets for each harmony (the base colour is always offset 0). */
const OFFSETS: Record<Harmony, number[]> = {
  analogous: [-30, 0, 30],
  complementary: [0, 180],
  split: [0, 150, 210],
  triadic: [0, 120, 240],
  tetradic: [0, 90, 180, 270],
  monochrome: [0],
};

/** The harmony colours for a base colour. Monochrome varies lightness instead of hue. */
export function harmony(base: string, kind: Harmony): string[] {
  const { h, s, l } = hexToHsl(base);
  if (kind === 'monochrome') return [-30, -15, 0, 15, 30].map((d) => (d === 0 ? base : hslToHex({ h, s, l: Math.min(95, Math.max(8, l + d)) })));
  return OFFSETS[kind].map((d) => (d === 0 ? base : hslToHex({ h: h + d, s, l })));
}

export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** Tailwind-style scale: the base colour sits at 500, lighter steps mix toward white, darker toward near-black. */
export function scale(base: string): { step: number; hex: string }[] {
  const white = '#ffffff';
  const dark = mixHex(base, '#000000', 0.8);
  const tint: Record<number, number> = { 50: 0.95, 100: 0.88, 200: 0.75, 300: 0.55, 400: 0.3 };
  const shade: Record<number, number> = { 600: 0.2, 700: 0.4, 800: 0.6, 900: 0.78, 950: 0.9 };
  return SCALE_STEPS.map((step) => ({
    step,
    hex: step === 500 ? base : step < 500 ? mixHex(base, white, tint[step]) : mixHex(base, dark, shade[step]),
  }));
}

export interface PaletteSlot {
  hex: string;
  locked: boolean;
}

export type PaletteMode = Harmony | 'random' | 'surprise';

/** A light-to-dark plan for five colours, shuffled so palettes do not all look alike. */
const LIGHTNESS_PLANS = [
  [92, 75, 58, 40, 22],
  [85, 65, 50, 35, 20],
  [70, 55, 45, 60, 30],
  [96, 60, 45, 30, 15],
  [80, 62, 52, 42, 28],
];

/**
 * A new five-colour palette. Locked slots stay; the others are filled from the chosen harmony around a
 * base hue (taken from the first locked colour, so new colours fit the ones you kept). "surprise" picks a
 * different harmony each time.
 */
export function generatePalette(slots: PaletteSlot[], kind: PaletteMode, rnd: () => number = Math.random): PaletteSlot[] {
  const mode: Harmony | 'random' = kind === 'surprise' ? (['analogous', 'complementary', 'split', 'triadic', 'tetradic', 'monochrome', 'random'] as const)[randInt(0, 6, rnd)] : kind;
  const anchor = slots.find((s) => s.locked)?.hex;
  const baseHue = anchor ? hexToHsl(anchor).h + randInt(-8, 8, rnd) : randInt(0, 359, rnd);
  const sat = randInt(45, 90, rnd);
  const plan = LIGHTNESS_PLANS[randInt(0, LIGHTNESS_PLANS.length - 1, rnd)];
  // which harmony hue each slot gets, in a random order
  const order = [0, 1, 2, 3, 4].sort(() => rnd() - 0.5);
  const make = (i: number): string => {
    const l = plan[i] + randInt(-4, 4, rnd);
    switch (mode) {
      case 'random':
        return hslToHex({ h: randInt(0, 359, rnd), s: randInt(40, 90, rnd), l: randInt(30, 80, rnd) });
      case 'monochrome':
        return hslToHex({ h: baseHue, s: sat + randInt(-15, 10, rnd), l });
      default: {
        const offs = OFFSETS[mode];
        const off = offs[order[i] % offs.length] + randInt(-10, 10, rnd);
        // the darkest and lightest slots are softened so the palette has neutrals to sit on
        const sx = i === 0 || i === 4 ? Math.round(sat * 0.45) : sat + randInt(-10, 10, rnd);
        return hslToHex({ h: baseHue + off, s: sx, l });
      }
    }
  };
  return slots.map((slot, i) => (slot.locked ? slot : { hex: make(i), locked: false }));
}

export type ExportFormat = 'css' | 'scss' | 'tailwind' | 'json';

export function exportColours(entries: { name: string; hex: string }[], format: ExportFormat): string {
  switch (format) {
    case 'scss':
      return entries.map((e) => `$${e.name}: ${e.hex};`).join('\n');
    case 'json':
      return JSON.stringify(Object.fromEntries(entries.map((e) => [e.name, e.hex])), null, 2);
    case 'tailwind': {
      // "brand-500" → colors: { brand: { 500: … } }; plain names stay flat
      const groups = new Map<string, [string, string][]>();
      const flat: [string, string][] = [];
      for (const e of entries) {
        const m = e.name.match(/^(.*)-(\d+)$/);
        if (m) groups.set(m[1], [...(groups.get(m[1]) ?? []), [m[2], e.hex]]);
        else flat.push([e.name, e.hex]);
      }
      const lines = [...flat.map(([k, v]) => `      '${k}': '${v}',`)];
      for (const [g, list] of groups) lines.push(`      '${g}': {`, ...list.map(([k, v]) => `        ${k}: '${v}',`), '      },');
      return ['// tailwind.config.js', 'module.exports = {', '  theme: {', '    extend: {', '      colors: {', ...lines.map((l) => '  ' + l), '      },', '    },', '  },', '};'].join('\n');
    }
    default:
      return [':root {', ...entries.map((e) => `  --${e.name}: ${e.hex};`), '}'].join('\n');
  }
}
