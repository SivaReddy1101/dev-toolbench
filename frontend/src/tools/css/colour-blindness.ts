import type { TextToolDefinition } from '../types';

// Machado et al. (2009) matrices at full severity, applied in linear RGB.
const MATRICES: Record<string, number[]> = {
  'Protanopia (no red)': [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  'Deuteranopia (no green)': [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  'Tritanopia (no blue)': [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const hex = (rgb: number[]) => '#' + rgb.map((c) => Math.round(clamp(c) * 255).toString(16).padStart(2, '0')).join('');

export function parseHex(text: string): number[] | null {
  let h = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

export function simulate(rgb: number[], m: number[]): string {
  const l = rgb.map(toLin);
  const out = [0, 1, 2].map((r) => m[r * 3] * l[0] + m[r * 3 + 1] * l[1] + m[r * 3 + 2] * l[2]);
  return hex(out.map((c) => toSrgb(clamp(c))));
}

const tool: TextToolDefinition = {
  id: 'colour-blindness',
  name: 'Colour Blindness Simulator',
  category: 'CSS & Colour',
  description: 'See how a palette looks with protanopia, deuteranopia, tritanopia and full colour blindness. One hex colour per line.',
  keywords: ['Check Colours for Colour-Blind Users', 'colour-blindness simulator (colours)', 'colour blind', 'color blind', 'accessibility', 'a11y', 'protanopia', 'deuteranopia', 'tritanopia', 'palette'],
  kind: 'text',
  inputMode: 'compact',
  allowSwap: false,
  inputPlaceholder: '#e74c3c\n#2ecc71\n#3498db',
  options: [],
  run(input: string) {
    const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return { output: '' };
    const bad = lines.find((l) => !parseHex(l));
    if (bad) return { output: '', error: `"${bad}" is not a hex colour like #3498db.` };
    const cols = Object.keys(MATRICES);
    const head = ['Original', ...cols.map((c) => c.split(' ')[0]), 'Achromatopsia'];
    const rows = lines.map((l) => {
      const rgb = parseHex(l)!;
      const grey = 0.2126 * toLin(rgb[0]) + 0.7152 * toLin(rgb[1]) + 0.0722 * toLin(rgb[2]);
      return [hex(rgb), ...cols.map((c) => simulate(rgb, MATRICES[c])), hex([toSrgb(grey), toSrgb(grey), toSrgb(grey)])];
    });
    const w = 15;
    return {
      output: [head.map((h) => h.padEnd(w)).join(''), ...rows.map((r) => r.map((c) => c.padEnd(w)).join(''))].join('\n'),
      info: 'Colours that end up close in a column are hard to tell apart for that group',
    };
  },
};

export default tool;
