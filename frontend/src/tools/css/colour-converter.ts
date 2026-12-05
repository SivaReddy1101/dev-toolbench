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

interface CMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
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

function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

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

function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);
  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100),
  };
}

function cmykToRgb({ c, m, y, k }: CMYK): RGB {
  const cn = clamp(c, 0, 100) / 100;
  const mn = clamp(m, 0, 100) / 100;
  const yn = clamp(y, 0, 100) / 100;
  const kn = clamp(k, 0, 100) / 100;
  return {
    r: Math.round(255 * (1 - cn) * (1 - kn)),
    g: Math.round(255 * (1 - mn) * (1 - kn)),
    b: Math.round(255 * (1 - yn) * (1 - kn)),
  };
}

function parseColor(raw: string): RGB | null {
  const s = raw.trim();

  // HEX: #RGB or #RRGGBB
  const hexMatch = s.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    let hex = hexMatch[1];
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

  // RGB: rgb(r, g, b)
  const rgbMatch = s.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r > 255 || g > 255 || b > 255) return null;
    return { r, g, b };
  }

  // HSL: hsl(h, s%, l%)
  const hslMatch = s.match(/^hsla?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%?\s*,\s*(\d+(?:\.\d+)?)%?(?:\s*,\s*[\d.]+)?\s*\)$/i);
  if (hslMatch) {
    const h = Number(hslMatch[1]);
    const sat = Number(hslMatch[2]);
    const l = Number(hslMatch[3]);
    if (sat < 0 || sat > 100 || l < 0 || l > 100) return null;
    return hslToRgb({ h, s: sat, l });
  }

  // CMYK: cmyk(c%, m%, y%, k%)
  const cmykMatch = s.match(
    /^cmyk\(\s*(\d+(?:\.\d+)?)%?\s*,\s*(\d+(?:\.\d+)?)%?\s*,\s*(\d+(?:\.\d+)?)%?\s*,\s*(\d+(?:\.\d+)?)%?\s*\)$/i
  );
  if (cmykMatch) {
    const c = Number(cmykMatch[1]);
    const m = Number(cmykMatch[2]);
    const y = Number(cmykMatch[3]);
    const k = Number(cmykMatch[4]);
    if ([c, m, y, k].some((v) => v < 0 || v > 100)) return null;
    return cmykToRgb({ c, m, y, k });
  }

  return null;
}

function splitColours(input: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;

  for (const ch of input) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if ((ch === '\n' || (ch === ',' && depth === 0))) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function relativeLuminance({ r, g, b }: RGB): number {
  const transform = (c: number) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

function formatColourBlock(rgb: RGB, label?: string): string {
  const hex = rgbToHex(rgb);
  const hsl = rgbToHsl(rgb);
  const cmyk = rgbToCmyk(rgb);
  const lines: string[] = [];
  if (label) lines.push(label);
  lines.push(`HEX:  ${hex}`);
  lines.push(`RGB:  rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`);
  lines.push(`HSL:  hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`);
  lines.push(`CMYK: cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`);
  return lines.join('\n');
}

const colourConverter: TextToolDefinition = {
  id: 'colour-converter',
  name: 'Colour Converter & Contrast Checker',
  category: 'CSS & Colour',
  description: 'Convert between HEX, RGB, HSL, and CMYK, and calculate WCAG contrast ratio for two colours.',
  keywords: ['Colour Converter (HEX, RGB, HSL) & Contrast Check', 'colour converter & wcag contrast', 'colour', 'color', 'hex', 'rgb', 'hsl', 'cmyk', 'wcag', 'contrast', 'accessibility'],
  kind: 'text',
  inputMode: 'compact',
  inputLabel: 'Colour (or 2 colours separated by comma/newline for WCAG contrast)',
  inputPlaceholder: '#3b82f6\n#ffffff',
  outputLabel: 'Converted Formats & Contrast',
  options: [],
  run(input: string, _options: ToolOptionValues): ToolRunResult {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return {
          output: '',
          error: 'Please enter a colour (e.g. #3b82f6, rgb(59, 130, 246), hsl(217, 91%, 60%), or cmyk(76%, 47%, 0%, 4%)).',
        };
      }

      const tokens = splitColours(trimmed);
      if (tokens.length > 2) {
        return { output: '', error: 'Please enter at most two colours.' };
      }

      const parsed = tokens.map((token) => ({ token, rgb: parseColor(token) }));
      for (const item of parsed) {
        if (!item.rgb) {
          return {
            output: '',
            error: `Unrecognized or out-of-range colour: "${item.token}".`,
          };
        }
      }

      if (parsed.length === 1 && parsed[0].rgb) {
        const rgb = parsed[0].rgb;
        return {
          output: formatColourBlock(rgb),
          info: rgbToHex(rgb),
        };
      }

      const rgb1 = parsed[0].rgb!;
      const rgb2 = parsed[1].rgb!;
      const l1 = relativeLuminance(rgb1);
      const l2 = relativeLuminance(rgb2);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      const ratio = (lighter + 0.05) / (darker + 0.05);
      const ratioFormatted = ratio.toFixed(2);

      const aaNormal = ratio >= 4.5 ? 'PASS' : 'FAIL';
      const aaLarge = ratio >= 3.0 ? 'PASS' : 'FAIL';
      const aaaNormal = ratio >= 7.0 ? 'PASS' : 'FAIL';
      const aaaLarge = ratio >= 4.5 ? 'PASS' : 'FAIL';

      const output = [
        formatColourBlock(rgb1, '--- Colour 1 ---'),
        '',
        formatColourBlock(rgb2, '--- Colour 2 ---'),
        '',
        '--- WCAG 2.1 Contrast ---',
        `Contrast Ratio: ${ratioFormatted}:1`,
        `AA Normal Text (>= 4.5:1):  ${aaNormal}`,
        `AA Large Text  (>= 3.0:1):  ${aaLarge}`,
        `AAA Normal Text (>= 7.0:1): ${aaaNormal}`,
        `AAA Large Text  (>= 4.5:1): ${aaaLarge}`,
      ].join('\n');

      return {
        output,
        info: `Contrast ${ratioFormatted}:1 (AA Normal: ${aaNormal})`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert colour.',
      };
    }
  },
};

export default colourConverter;
