// Random colours that go together: a harmony (how hues relate) and a tone (how bright and saturated).
import { hslToHex, randInt } from './colour';

export type RandomHarmony = 'analogous' | 'complementary' | 'triadic' | 'monochromatic' | 'random';
export type RandomTone = 'vibrant' | 'pastel' | 'muted' | 'dark' | 'any';

export const RANDOM_HARMONIES: { value: RandomHarmony; label: string }[] = [
  { value: 'analogous', label: 'Analogous (neighbours)' },
  { value: 'complementary', label: 'Complementary (opposites)' },
  { value: 'triadic', label: 'Triadic (three-way)' },
  { value: 'monochromatic', label: 'One hue, light to dark' },
  { value: 'random', label: 'Anything goes' },
];
export const RANDOM_TONES: { value: RandomTone; label: string }[] = [
  { value: 'vibrant', label: 'Vibrant' },
  { value: 'pastel', label: 'Pastel' },
  { value: 'muted', label: 'Muted' },
  { value: 'dark', label: 'Dark' },
  { value: 'any', label: 'Any' },
];

function tone(t: RandomTone, rnd: () => number): { s: number; l: number } {
  switch (t) {
    case 'pastel':
      return { s: randInt(55, 80, rnd), l: randInt(72, 86, rnd) };
    case 'vibrant':
      return { s: randInt(70, 95, rnd), l: randInt(45, 60, rnd) };
    case 'muted':
      return { s: randInt(20, 45, rnd), l: randInt(40, 65, rnd) };
    case 'dark':
      return { s: randInt(35, 75, rnd), l: randInt(14, 30, rnd) };
    default:
      return { s: randInt(30, 95, rnd), l: randInt(30, 75, rnd) };
  }
}

/** `count` hex colours (lower case). */
export function randomColours(count: number, harmony: RandomHarmony, t: RandomTone, rnd: () => number = Math.random): string[] {
  const n = Math.max(1, Math.min(20, Math.floor(count)));
  const base = randInt(0, 359, rnd);
  const baseTone = tone(t, rnd);
  const step = randInt(18, 32, rnd);
  return Array.from({ length: n }, (_, i) => {
    let { s, l } = harmony === 'monochromatic' ? baseTone : tone(t, rnd);
    let h = base;
    if (harmony === 'analogous') h = base + i * step;
    else if (harmony === 'complementary') h = base + (i % 2) * 180 + Math.floor(i / 2) * 15;
    else if (harmony === 'triadic') h = base + (i % 3) * 120 + Math.floor(i / 3) * 15;
    else if (harmony === 'monochromatic') {
      l = Math.round(18 + (i / Math.max(1, n - 1)) * 66);
      s = baseTone.s;
    } else h = randInt(0, 359, rnd);
    return hslToHex({ h: ((h % 360) + 360) % 360, s, l }).toLowerCase();
  });
}
