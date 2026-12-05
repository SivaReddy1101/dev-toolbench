// Model behind the CSS gradient editor: build CSS from settings, read CSS back, random gradients.
import { hslToHex, mixHex, normHex, randInt } from './colour';

export type GradientType = 'linear' | 'radial' | 'conic';
export interface GradientStop {
  id: number;
  colour: string; // "#rrggbb"
  pos: number; // 0–100 %
}
export interface Gradient {
  type: GradientType;
  angle: number; // linear direction / conic start, degrees
  shape: 'circle' | 'ellipse'; // radial only
  x: number; // radial/conic centre, %
  y: number;
  repeating: boolean;
  stops: GradientStop[];
}

export const DEFAULT_GRADIENT: Gradient = {
  type: 'linear',
  angle: 135,
  shape: 'circle',
  x: 50,
  y: 50,
  repeating: false,
  stops: [
    { id: 1, colour: '#6366f1', pos: 0 },
    { id: 2, colour: '#ec4899', pos: 100 },
  ],
};

export const sortedStops = (g: Gradient) => [...g.stops].sort((a, b) => a.pos - b.pos);

const round = (n: number) => Math.round(n * 10) / 10;

/** The gradient function, e.g. "linear-gradient(135deg, #6366f1 0%, #ec4899 100%)". */
export function gradientCss(g: Gradient): string {
  const stops = sortedStops(g)
    .map((s) => `${s.colour} ${round(s.pos)}%`)
    .join(', ');
  const at = `at ${round(g.x)}% ${round(g.y)}%`;
  const centred = g.x === 50 && g.y === 50;
  const prefix = g.repeating ? 'repeating-' : '';
  if (g.type === 'radial') return `${prefix}radial-gradient(${g.shape}${centred ? '' : ' ' + at}, ${stops})`;
  if (g.type === 'conic') {
    const parts = [g.angle ? `from ${g.angle}deg` : '', centred ? '' : at].filter(Boolean).join(' ');
    return `${prefix}conic-gradient(${parts ? parts + ', ' : ''}${stops})`;
  }
  return `${prefix}linear-gradient(${g.angle}deg, ${stops})`;
}

/** A full CSS rule body; the solid colour first is for very old browsers and while images load. */
export function gradientDeclarations(g: Gradient, fallback = true): string {
  const first = sortedStops(g)[0]?.colour ?? '#000000';
  return [fallback ? `background-color: ${first};` : '', `background-image: ${gradientCss(g)};`].filter(Boolean).join('\n');
}

/** Tailwind arbitrary value (spaces become underscores). */
export const gradientTailwind = (g: Gradient) => `bg-[${gradientCss(g).replace(/,\s*/g, ',').replace(/\s+/g, '_')}]`;

/** Colour at a position (0–100) along the stops, used when a new stop is added. */
export function colourAt(g: Gradient, pos: number): string {
  const s = sortedStops(g);
  if (!s.length) return '#000000';
  if (pos <= s[0].pos) return s[0].colour;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i];
    const b = s[i + 1];
    if (pos <= b.pos) return mixHex(a.colour, b.colour, b.pos === a.pos ? 0 : (pos - a.pos) / (b.pos - a.pos));
  }
  return s[s.length - 1].colour;
}

const NAMED: Record<string, string> = {
  white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00',
  orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', gray: '#808080', grey: '#808080', transparent: '#ffffff',
  cyan: '#00ffff', magenta: '#ff00ff', teal: '#008080', navy: '#000080',
};

function readColour(text: string): string | null {
  const t = text.trim().toLowerCase();
  const hex = normHex(t);
  if (hex) return hex;
  if (NAMED[t]) return NAMED[t];
  const rgb = t.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
  if (rgb) return '#' + [rgb[1], rgb[2], rgb[3]].map((v) => Math.min(255, +v).toString(16).padStart(2, '0')).join('');
  const hsl = t.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/);
  if (hsl) return hslToHex({ h: +hsl[1], s: +hsl[2], l: +hsl[3] });
  return null;
}

/** Split on commas that are not inside brackets. */
function splitTop(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const SIDES: Record<string, number> = {
  'to top': 0, 'to top right': 45, 'to right top': 45, 'to right': 90, 'to bottom right': 135, 'to right bottom': 135,
  'to bottom': 180, 'to bottom left': 225, 'to left bottom': 225, 'to left': 270, 'to top left': 315, 'to left top': 315,
};
const KEYWORD_POS: Record<string, number> = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };

/**
 * Read a gradient someone pasted, e.g. from a design tool or another site. Accepts a bare function or a
 * "background: …;" line. Returns null when it is not a gradient this editor can show.
 */
export function parseGradient(css: string): Gradient | null {
  const m = css.match(/(repeating-)?(linear|radial|conic)-gradient\(([\s\S]*)\)/i);
  if (!m) return null;
  const type = m[2].toLowerCase() as GradientType;
  const parts = splitTop(m[3]);
  const g: Gradient = { ...DEFAULT_GRADIENT, type, repeating: !!m[1], angle: type === 'conic' ? 0 : 180, stops: [] };
  let first = parts[0]?.toLowerCase() ?? '';
  const firstIsColour = readColour(first.split(/\s+(?![^(]*\))/)[0]) !== null;
  if (!firstIsColour) {
    parts.shift();
    if (type === 'linear') {
      const deg = first.match(/(-?[\d.]+)(deg|turn|rad)/);
      if (deg) g.angle = Math.round(deg[2] === 'turn' ? +deg[1] * 360 : deg[2] === 'rad' ? (+deg[1] * 180) / Math.PI : +deg[1]);
      else if (SIDES[first.trim()] !== undefined) g.angle = SIDES[first.trim()];
    } else {
      if (type === 'radial') g.shape = /ellipse/.test(first) ? 'ellipse' : /circle/.test(first) ? 'circle' : 'ellipse';
      const from = first.match(/from\s+(-?[\d.]+)deg/);
      if (from) g.angle = Math.round(+from[1]);
      const at = first.match(/at\s+(\S+)(?:\s+(\S+))?/);
      if (at) {
        const val = (v: string | undefined, fallback: number) =>
          v === undefined ? fallback : v.endsWith('%') ? parseFloat(v) : KEYWORD_POS[v] ?? fallback;
        g.x = val(at[1], 50);
        g.y = val(at[2], 50);
        if (at[1] === 'top' || at[1] === 'bottom') [g.x, g.y] = [50, KEYWORD_POS[at[1]]];
      }
    }
    first = '';
  }
  const raw = parts.map((p) => {
    const colourText = p.match(/^(#[0-9a-f]+|[a-z]+\([^)]*\)|[a-z]+)/i)?.[0] ?? '';
    const pct = p.slice(colourText.length).match(/(-?[\d.]+)%/);
    return { colour: readColour(colourText), pos: pct ? +pct[1] : null };
  });
  if (raw.length < 2 || raw.some((r) => !r.colour)) return null;
  raw.forEach((r, i) => {
    const pos = r.pos ?? (i / (raw.length - 1)) * 100;
    g.stops.push({ id: i + 1, colour: r.colour!, pos: Math.min(100, Math.max(0, pos)) });
  });
  return g;
}

/** Two to four colours that go together, spread evenly. */
export function randomGradient(rnd: () => number = Math.random, base: Gradient = DEFAULT_GRADIENT): Gradient {
  const n = randInt(2, 3, rnd);
  const hue = randInt(0, 359, rnd);
  const step = [25, 40, 60, 150][randInt(0, 3, rnd)];
  const stops = Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    colour: hslToHex({ h: hue + i * step, s: randInt(65, 95, rnd), l: randInt(50, 65, rnd) }),
    pos: Math.round((i / (n - 1)) * 100),
  }));
  return { ...base, angle: base.type === 'linear' ? randInt(0, 7, rnd) * 45 : base.angle, stops };
}

export const GRADIENT_PRESETS: { name: string; css: string }[] = [
  { name: 'Indigo to pink', css: 'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)' },
  { name: 'Sunset', css: 'linear-gradient(90deg, #f97316 0%, #ef4444 50%, #a855f7 100%)' },
  { name: 'Ocean', css: 'linear-gradient(180deg, #0ea5e9 0%, #1e3a8a 100%)' },
  { name: 'Mint', css: 'linear-gradient(135deg, #a7f3d0 0%, #14b8a6 100%)' },
  { name: 'Peach', css: 'linear-gradient(45deg, #fde68a 0%, #fca5a5 100%)' },
  { name: 'Night', css: 'linear-gradient(160deg, #0f172a 0%, #334155 100%)' },
  { name: 'Spotlight', css: 'radial-gradient(circle at 30% 30%, #fef3c7 0%, #f59e0b 45%, #78350f 100%)' },
  { name: 'Colour wheel', css: 'conic-gradient(#ef4444 0%, #eab308 17%, #22c55e 33%, #06b6d4 50%, #3b82f6 67%, #a855f7 83%, #ef4444 100%)' },
];
