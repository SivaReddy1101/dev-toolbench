// How colours look with colour-vision deficiencies, and which colours become hard to tell apart.

// Machado et al. (2009) matrices at full severity, applied in linear RGB.
export const VISIONS: { id: string; name: string; note: string; m: number[] | null }[] = [
  { id: 'normal', name: 'Normal vision', note: 'What most people see', m: null },
  { id: 'protan', name: 'Protanopia', note: 'No red cones · about 1 in 100 men', m: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998] },
  { id: 'deutan', name: 'Deuteranopia', note: 'No green cones · the most common, about 1 in 100 men (6 in 100 have a milder form)', m: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881] },
  { id: 'tritan', name: 'Tritanopia', note: 'No blue cones · rare', m: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] },
  { id: 'achroma', name: 'Achromatopsia', note: 'No colour at all · very rare; also how a greyscale print looks', m: [] },
];

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const hex = (rgb: number[]) => '#' + rgb.map((c) => Math.round(clamp(c) * 255).toString(16).padStart(2, '0')).join('');

export function hexToUnit(text: string): number[] | null {
  let h = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

/** The colour as seen with the given vision type. */
export function simulateHex(colour: string, visionId: string): string {
  const rgb = hexToUnit(colour);
  if (!rgb) return colour;
  const v = VISIONS.find((x) => x.id === visionId);
  if (!v || !v.m) return hex(rgb);
  const l = rgb.map(toLin);
  if (!v.m.length) {
    const g = toSrgb(0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]);
    return hex([g, g, g]);
  }
  const m = v.m;
  return hex([0, 1, 2].map((r) => toSrgb(clamp(m[r * 3] * l[0] + m[r * 3 + 1] * l[1] + m[r * 3 + 2] * l[2]))));
}

function lab(colour: string): [number, number, number] {
  const [r, g, b] = (hexToUnit(colour) ?? [0, 0, 0]).map(toLin);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Perceived difference (CIE76 ΔE). Under about 10 two colours are easy to confuse in small areas. */
export function difference(a: string, b: string): number {
  const p = lab(a);
  const q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

export const CONFUSABLE = 12;

export interface Clash {
  vision: string;
  a: number;
  b: number;
  diff: number;
}

/** Pairs that are clearly different with normal vision but look alike for a vision type. */
export function clashes(colours: string[]): Clash[] {
  const out: Clash[] = [];
  for (const v of VISIONS.slice(1)) {
    for (let i = 0; i < colours.length; i++)
      for (let j = i + 1; j < colours.length; j++) {
        if (difference(colours[i], colours[j]) < CONFUSABLE) continue; // already alike for everyone
        const d = difference(simulateHex(colours[i], v.id), simulateHex(colours[j], v.id));
        if (d < CONFUSABLE) out.push({ vision: v.id, a: i, b: j, diff: d });
      }
  }
  return out;
}
