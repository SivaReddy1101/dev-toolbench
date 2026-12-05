/** Find the main colours of an image with k-means on a sample of its pixels. */

export interface Swatch {
  r: number;
  g: number;
  b: number;
  hex: string;
  share: number;
}

const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

export function extractColours(rgba: Uint8ClampedArray | Uint8Array, k: number, maxSamples = 20000): Swatch[] {
  const pts: [number, number, number][] = [];
  const pixels = rgba.length / 4;
  const step = Math.max(1, Math.floor(pixels / maxSamples));
  for (let i = 0; i < pixels; i += step) {
    if (rgba[i * 4 + 3] < 128) continue; // skip transparent
    pts.push([rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]]);
  }
  if (!pts.length) return [];
  k = Math.max(1, Math.min(k, pts.length));

  // k-means++ start: spread the first centres out
  const centres: [number, number, number][] = [pts[Math.floor(pts.length / 2)]];
  const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  while (centres.length < k) {
    let best = pts[0];
    let bestD = -1;
    for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 2000))) {
      const d = Math.min(...centres.map((c) => d2(pts[i], c)));
      if (d > bestD) {
        bestD = d;
        best = pts[i];
      }
    }
    centres.push([...best]);
  }

  const assign = new Uint16Array(pts.length);
  for (let iter = 0; iter < 12; iter++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < pts.length; i++) {
      let bi = 0;
      let bd = Infinity;
      for (let c = 0; c < centres.length; c++) {
        const d = d2(pts[i], centres[c]);
        if (d < bd) {
          bd = d;
          bi = c;
        }
      }
      assign[i] = bi;
      const s = sums[bi];
      s[0] += pts[i][0];
      s[1] += pts[i][1];
      s[2] += pts[i][2];
      s[3]++;
    }
    let moved = 0;
    sums.forEach((s, c) => {
      if (!s[3]) return;
      const next: [number, number, number] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
      moved += d2(next, centres[c]);
      centres[c] = next;
    });
    if (moved < 1) break;
  }

  const counts = centres.map(() => 0);
  for (let i = 0; i < pts.length; i++) counts[assign[i]]++;
  return centres
    .map((c, i) => ({ r: Math.round(c[0]), g: Math.round(c[1]), b: Math.round(c[2]), hex: toHex(c[0], c[1], c[2]), share: counts[i] / pts.length }))
    .filter((s) => s.share > 0)
    .sort((a, b) => b.share - a.share);
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

export function colourFormats(r: number, g: number, b: number): [string, string][] {
  const [h, s, l] = rgbToHsl(r, g, b);
  const k = 1 - Math.max(r, g, b) / 255;
  const cmyk = k === 1 ? [0, 0, 0, 100] : [r, g, b].map((v) => Math.round(((1 - v / 255 - k) / (1 - k)) * 100)).concat(Math.round(k * 100));
  return [
    ['HEX', toHex(r, g, b)],
    ['RGB', `rgb(${r}, ${g}, ${b})`],
    ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
    ['CMYK', `cmyk(${cmyk.join('%, ')}%)`],
    ['Decimal', String((r << 16) + (g << 8) + b)],
  ];
}
