// Read any CSS colour a developer might paste, and write it back in every common format.
import { rgbToHsl } from './colour';

export interface RGBA {
  r: number; // 0–255
  g: number;
  b: number;
  a: number; // 0–1
}

const N =
  'aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff,beige:f5f5dc,bisque:ffe4c4,black:000000,blanchedalmond:ffebcd,blue:0000ff,blueviolet:8a2be2,brown:a52a2a,burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00,chocolate:d2691e,coral:ff7f50,cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c,cyan:00ffff,darkblue:00008b,darkcyan:008b8b,darkgoldenrod:b8860b,darkgray:a9a9a9,darkgreen:006400,darkgrey:a9a9a9,darkkhaki:bdb76b,darkmagenta:8b008b,darkolivegreen:556b2f,darkorange:ff8c00,darkorchid:9932cc,darkred:8b0000,darksalmon:e9967a,darkseagreen:8fbc8f,darkslateblue:483d8b,darkslategray:2f4f4f,darkslategrey:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,deepskyblue:00bfff,dimgray:696969,dimgrey:696969,dodgerblue:1e90ff,firebrick:b22222,floralwhite:fffaf0,forestgreen:228b22,fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,goldenrod:daa520,gray:808080,green:008000,greenyellow:adff2f,grey:808080,honeydew:f0fff0,hotpink:ff69b4,indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa,lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080,lightcyan:e0ffff,lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightgrey:d3d3d3,lightpink:ffb6c1,lightsalmon:ffa07a,lightseagreen:20b2aa,lightskyblue:87cefa,lightslategray:778899,lightslategrey:778899,lightsteelblue:b0c4de,lightyellow:ffffe0,lime:00ff00,limegreen:32cd32,linen:faf0e6,magenta:ff00ff,maroon:800000,mediumaquamarine:66cdaa,mediumblue:0000cd,mediumorchid:ba55d3,mediumpurple:9370db,mediumseagreen:3cb371,mediumslateblue:7b68ee,mediumspringgreen:00fa9a,mediumturquoise:48d1cc,mediumvioletred:c71585,midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,navajowhite:ffdead,navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500,orangered:ff4500,orchid:da70d6,palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee,palevioletred:db7093,papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,pink:ffc0cb,plum:dda0dd,powderblue:b0e0e6,purple:800080,rebeccapurple:663399,red:ff0000,rosybrown:bc8f8f,royalblue:4169e1,saddlebrown:8b4513,salmon:fa8072,sandybrown:f4a460,seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,silver:c0c0c0,skyblue:87ceeb,slateblue:6a5acd,slategray:708090,slategrey:708090,snow:fffafa,springgreen:00ff7f,steelblue:4682b4,tan:d2b48c,teal:008080,thistle:d8bfd8,tomato:ff6347,turquoise:40e0d0,violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,yellowgreen:9acd32';

export const NAMED_COLOURS: Record<string, string> = Object.fromEntries(N.split(',').map((p) => p.split(':')));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const num = (t: string, scale: number) => (t.endsWith('%') ? (parseFloat(t) / 100) * scale : parseFloat(t));
const alphaOf = (t: string | undefined) => (t === undefined ? 1 : clamp(t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t), 0, 1));
const hue = (t: string) => {
  const v = parseFloat(t);
  if (/turn$/.test(t)) return v * 360;
  if (/rad$/.test(t)) return (v * 180) / Math.PI;
  return v;
};

function hslToRgbF(h: number, s: number, l: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Arguments of a CSS function, in either "1, 2, 3, 0.5" or "1 2 3 / 50%" form. */
function args(body: string): { parts: string[]; alpha?: string } {
  const [main, slashAlpha] = body.split('/');
  const parts = main.split(/[\s,]+/).filter(Boolean);
  if (slashAlpha !== undefined) return { parts, alpha: slashAlpha.trim() };
  if (parts.length === 4) return { parts: parts.slice(0, 3), alpha: parts[3] };
  return { parts };
}

/**
 * Read a colour: #rgb, #rgba, #rrggbb, #rrggbbaa, rgb()/rgba(), hsl()/hsla(), hsv()/hsb(), hwb(), cmyk(),
 * a CSS colour name, "0xAARRGGBB" / "0xRRGGBB" (Android, Flutter) or three numbers "59 130 246".
 */
export function parseColour(input: string): RGBA | null {
  const t = input.trim().toLowerCase().replace(/;$/, '');
  if (!t) return null;
  if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (NAMED_COLOURS[t]) return parseColour('#' + NAMED_COLOURS[t]);
  const ox = t.match(/^0x([0-9a-f]{8}|[0-9a-f]{6})$/);
  if (ox) {
    const h = ox[1];
    return h.length === 8
      ? { a: parseInt(h.slice(0, 2), 16) / 255, r: parseInt(h.slice(2, 4), 16), g: parseInt(h.slice(4, 6), 16), b: parseInt(h.slice(6, 8), 16) }
      : { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
  }
  const hex = t.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  const fn = t.match(/^([a-z]+)\(\s*([^)]*)\)$/);
  if (fn) {
    const { parts, alpha } = args(fn[2]);
    if (parts.length < 3) return null;
    const a = alphaOf(alpha);
    switch (fn[1]) {
      case 'rgb':
      case 'rgba': {
        const [r, g, b] = parts.map((p) => clamp(num(p, 255), 0, 255));
        return [r, g, b].some(Number.isNaN) ? null : { r, g, b, a };
      }
      case 'hsl':
      case 'hsla': {
        const [r, g, b] = hslToRgbF(((hue(parts[0]) % 360) + 360) % 360, clamp(parseFloat(parts[1]) / 100, 0, 1), clamp(parseFloat(parts[2]) / 100, 0, 1));
        return { r, g, b, a };
      }
      case 'hsv':
      case 'hsb': {
        const h = ((hue(parts[0]) % 360) + 360) % 360;
        const s = clamp(parseFloat(parts[1]) / 100, 0, 1);
        const v = clamp(parseFloat(parts[2]) / 100, 0, 1);
        const l = v * (1 - s / 2);
        const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
        const [r, g, b] = hslToRgbF(h, sl, l);
        return { r, g, b, a };
      }
      case 'hwb': {
        const h = ((hue(parts[0]) % 360) + 360) % 360;
        let w = parseFloat(parts[1]) / 100;
        let bl = parseFloat(parts[2]) / 100;
        if (w + bl > 1) [w, bl] = [w / (w + bl), bl / (w + bl)];
        const [r, g, b] = hslToRgbF(h, 1, 0.5).map((c) => (c / 255) * (1 - w - bl) + w).map((c) => c * 255);
        return { r, g, b, a };
      }
      case 'cmyk': {
        const all = fn[2].split(/[\s,]+/).filter(Boolean);
        if (all.length < 4) return null;
        const [c, m, y, k] = all.map((p) => clamp(parseFloat(p) / (p.endsWith('%') || parseFloat(p) > 1 ? 100 : 1), 0, 1));
        return { r: 255 * (1 - c) * (1 - k), g: 255 * (1 - m) * (1 - k), b: 255 * (1 - y) * (1 - k), a: 1 };
      }
    }
    return null;
  }
  const three = t.match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})$/);
  if (three) {
    const [r, g, b] = [three[1], three[2], three[3]].map(Number);
    if (r <= 255 && g <= 255 && b <= 255) return { r, g, b, a: 1 };
  }
  return null;
}

const h2 = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
const r1 = (n: number) => Math.round(n * 10) / 10;
const a2 = (a: number) => String(Math.round(a * 100) / 100);

export function toHex({ r, g, b }: RGBA): string {
  return `#${h2(r)}${h2(g)}${h2(b)}`;
}

export function hsv({ r, g, b }: RGBA): [number, number, number] {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const d = max - Math.min(rn, gn, bn);
  const { h } = rgbToHsl({ r, g, b });
  return [h, max === 0 ? 0 : Math.round((d / max) * 100), Math.round(max * 100)];
}

/** Nearest CSS colour name (exact when the distance is 0). */
export function nearestName(c: RGBA): { name: string; exact: boolean } {
  let best = { name: 'black', d: Infinity };
  for (const [name, hex] of Object.entries(NAMED_COLOURS)) {
    const n = parseColour('#' + hex)!;
    // weighted distance: closer to how different the colours look than plain RGB distance
    const d = 2 * (n.r - c.r) ** 2 + 4 * (n.g - c.g) ** 2 + 3 * (n.b - c.b) ** 2;
    if (d < best.d) best = { name, d };
  }
  return { name: best.name, exact: best.d === 0 };
}

export interface ColourFormat {
  label: string;
  value: string;
  group: 'CSS' | 'Other' | 'Code';
}

export function formats(c: RGBA): ColourFormat[] {
  const R = Math.round(c.r);
  const G = Math.round(c.g);
  const B = Math.round(c.b);
  const A = Math.round(c.a * 255);
  const { h, s, l } = rgbToHsl({ r: R, g: G, b: B });
  const [hh, sv, v] = hsv(c);
  const white = Math.round((Math.min(R, G, B) / 255) * 100);
  const black = Math.round((1 - Math.max(R, G, B) / 255) * 100);
  const k = 1 - Math.max(R, G, B) / 255;
  const cmy = (x: number) => (k >= 1 ? 0 : Math.round(((1 - x / 255 - k) / (1 - k)) * 100));
  const name = nearestName(c);
  const hex = toHex(c);
  const argb = `${h2(A)}${hex.slice(1)}`.toUpperCase();
  return [
    { group: 'CSS', label: 'HEX', value: hex },
    { group: 'CSS', label: 'HEX with alpha', value: `${hex}${h2(A)}` },
    { group: 'CSS', label: 'RGB', value: `rgb(${R}, ${G}, ${B})` },
    { group: 'CSS', label: 'RGBA', value: `rgba(${R}, ${G}, ${B}, ${a2(c.a)})` },
    { group: 'CSS', label: 'HSL', value: `hsl(${h}, ${s}%, ${l}%)` },
    { group: 'CSS', label: 'HSLA', value: `hsla(${h}, ${s}%, ${l}%, ${a2(c.a)})` },
    { group: 'CSS', label: 'HWB', value: `hwb(${h} ${white}% ${black}%${c.a < 1 ? ` / ${a2(c.a)}` : ''})` },
    { group: 'CSS', label: name.exact ? 'CSS name' : 'Nearest CSS name', value: name.name },
    { group: 'Other', label: 'HSV / HSB', value: `hsv(${hh}, ${sv}%, ${v}%)` },
    { group: 'Other', label: 'CMYK', value: `cmyk(${cmy(R)}%, ${cmy(G)}%, ${cmy(B)}%, ${Math.round(k * 100)}%)` },
    { group: 'Other', label: 'RGB 0–1', value: `${r1(R / 255)}, ${r1(G / 255)}, ${r1(B / 255)}`.replace(/(\d\.\d)\d*/g, '$1') },
    { group: 'Other', label: 'Decimal', value: String((R << 16) + (G << 8) + B) },
    { group: 'Code', label: 'Android / Flutter', value: `0x${argb}` },
    { group: 'Code', label: 'Swift (UIColor)', value: `UIColor(red: ${(R / 255).toFixed(3)}, green: ${(G / 255).toFixed(3)}, blue: ${(B / 255).toFixed(3)}, alpha: ${a2(c.a)})` },
    { group: 'Code', label: '.NET', value: `Color.FromArgb(${A}, ${R}, ${G}, ${B})` },
    { group: 'Code', label: 'Tailwind', value: `bg-[${hex}${c.a < 1 ? h2(A) : ''}]` },
  ];
}
