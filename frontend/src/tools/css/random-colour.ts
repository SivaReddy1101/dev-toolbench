import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

interface HSL {
  h: number;
  s: number;
  l: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const ln = Math.min(100, Math.max(0, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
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

  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => Math.min(255, Math.max(0, n)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickSaturationAndLightness(mood: string): { s: number; l: number } {
  switch (mood) {
    case 'pastel':
      return { s: randInt(55, 80), l: randInt(72, 86) };
    case 'vibrant':
      return { s: randInt(70, 95), l: randInt(45, 60) };
    case 'muted':
      return { s: randInt(20, 45), l: randInt(40, 65) };
    default:
      return { s: randInt(30, 95), l: randInt(30, 75) };
  }
}

const randomColour: TextToolDefinition = {
  id: 'random-colour',
  name: 'Random Colour Generator',
  category: 'CSS & Colour',
  description: 'Generate random harmonious colours in HEX, RGB, and HSL formats.',
  keywords: ['Random Colour Picker', 'random harmonious colour generator', 'random', 'colour', 'color', 'harmony', 'hex', 'rgb', 'hsl', 'palette'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'Generated Colours',
  options: [
    {
      id: 'count',
      label: 'Number of Colours',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 20,
    },
    {
      id: 'harmony',
      label: 'Harmony Mode',
      type: 'select',
      defaultValue: 'analogous',
      choices: [
        { value: 'analogous', label: 'Analogous' },
        { value: 'complementary', label: 'Complementary' },
        { value: 'triadic', label: 'Triadic' },
        { value: 'monochromatic', label: 'Monochromatic' },
        { value: 'random', label: 'Pure Random' },
      ],
    },
    {
      id: 'mood',
      label: 'Tone / Saturation',
      type: 'select',
      defaultValue: 'vibrant',
      choices: [
        { value: 'vibrant', label: 'Vibrant' },
        { value: 'pastel', label: 'Pastel' },
        { value: 'muted', label: 'Muted' },
        { value: 'any', label: 'Any' },
      ],
    },
  ],
  run(_input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const count = Math.floor(Number(options.count ?? 5));
      if (Number.isNaN(count) || count < 1 || count > 20) {
        return { output: '', error: 'Number of colours must be between 1 and 20.' };
      }

      const harmony = String(options.harmony ?? 'analogous');
      const mood = String(options.mood ?? 'vibrant');
      const baseHue = randInt(0, 359);
      const baseTone = pickSaturationAndLightness(mood);

      const colours: HSL[] = [];
      for (let i = 0; i < count; i++) {
        const tone = harmony === 'monochromatic' ? baseTone : pickSaturationAndLightness(mood);
        let h = baseHue;
        let s = tone.s;
        let l = tone.l;

        switch (harmony) {
          case 'analogous':
            h = (baseHue + i * 25) % 360;
            break;
          case 'complementary':
            h = (baseHue + (i % 2) * 180 + Math.floor(i / 2) * 15) % 360;
            break;
          case 'triadic':
            h = (baseHue + (i % 3) * 120 + Math.floor(i / 3) * 15) % 360;
            break;
          case 'monochromatic':
            l = Math.min(90, Math.max(15, 20 + Math.round((i / Math.max(1, count - 1)) * 65)));
            s = baseTone.s;
            break;
          default:
            h = randInt(0, 359);
            break;
        }

        colours.push({ h, s, l });
      }

      const lines = colours.map((hsl, idx) => {
        const rgb = hslToRgb(hsl);
        const hex = rgbToHex(rgb);
        return `${idx + 1}. ${hex}  |  rgb(${rgb.r}, ${rgb.g}, ${rgb.b})  |  hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
      });

      return {
        output: lines.join('\n'),
        info: `Generated ${count} ${harmony} colour${count === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate random colours.',
      };
    }
  },
};

export default randomColour;
