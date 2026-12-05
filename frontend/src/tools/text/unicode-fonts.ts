import type { TextToolDefinition, ToolOptionValues } from '../types';

/** Unicode "Mathematical Alphanumeric Symbols" blocks: base code point for A, a and 0 (if any), plus holes. */
interface Alphabet {
  label: string;
  upper?: number;
  lower?: number;
  digit?: number;
  holes?: Record<string, number>;
}

const MATH: Record<string, Alphabet> = {
  bold: { label: 'Bold', upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
  italic: { label: 'Italic', upper: 0x1d434, lower: 0x1d44e, holes: { h: 0x210e } },
  boldItalic: { label: 'Bold italic', upper: 0x1d468, lower: 0x1d482 },
  script: {
    label: 'Script (handwriting)',
    upper: 0x1d49c,
    lower: 0x1d4b6,
    holes: { B: 0x212c, E: 0x2130, F: 0x2131, H: 0x210b, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211b, e: 0x212f, g: 0x210a, o: 0x2134 },
  },
  boldScript: { label: 'Bold script', upper: 0x1d4d0, lower: 0x1d4ea },
  fraktur: { label: 'Gothic (Fraktur)', upper: 0x1d504, lower: 0x1d51e, holes: { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 } },
  boldFraktur: { label: 'Bold gothic', upper: 0x1d56c, lower: 0x1d586 },
  doubleStruck: {
    label: 'Double-struck (outline)',
    upper: 0x1d538,
    lower: 0x1d552,
    digit: 0x1d7d8,
    holes: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 },
  },
  sans: { label: 'Sans-serif', upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 },
  sansBold: { label: 'Sans-serif bold', upper: 0x1d5d4, lower: 0x1d5ee, digit: 0x1d7ec },
  sansItalic: { label: 'Sans-serif italic', upper: 0x1d608, lower: 0x1d622 },
  sansBoldItalic: { label: 'Sans-serif bold italic', upper: 0x1d63c, lower: 0x1d656 },
  mono: { label: 'Monospace (typewriter)', upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
  circled: { label: 'Circled', upper: 0x24b6, lower: 0x24d0, holes: { '0': 0x24ea, ...Object.fromEntries([...'123456789'].map((d, i) => [d, 0x2460 + i])) } },
  circledBlack: { label: 'Circled (black)', upper: 0x1f150, lower: 0x1f150 },
  squared: { label: 'Squared', upper: 0x1f130, lower: 0x1f130 },
  squaredBlack: { label: 'Squared (black)', upper: 0x1f170, lower: 0x1f170 },
};

const SMALL_CAPS = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
const UPSIDE: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: 'ꓭ', C: 'Ɔ', D: 'ꓷ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ', K: 'ꓘ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Q', R: 'ꓤ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0',
  '.': '˙', ',': "'", "'": ',', '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', _: '‾', '&': '⅋',
};
const SUPER: Record<string, string> = {
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
};
const SUB: Record<string, string> = {
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
};
const COMBINING: Record<string, { label: string; mark: string }> = {
  strike: { label: 'Strikethrough', mark: '̶' },
  underline: { label: 'Underline', mark: '̲' },
  doubleUnderline: { label: 'Double underline', mark: '̳' },
  slash: { label: 'Slashed', mark: '̸' },
};

function mapMath(text: string, a: Alphabet): string {
  let out = '';
  for (const ch of text) {
    const hole = a.holes?.[ch];
    if (hole) out += String.fromCodePoint(hole);
    else if (ch >= 'A' && ch <= 'Z' && a.upper) out += String.fromCodePoint(a.upper + ch.charCodeAt(0) - 65);
    else if (ch >= 'a' && ch <= 'z' && a.lower) out += String.fromCodePoint(a.lower + ch.charCodeAt(0) - 97);
    else if (ch >= '0' && ch <= '9' && a.digit) out += String.fromCodePoint(a.digit + ch.charCodeAt(0) - 48);
    else out += ch;
  }
  return out;
}

export const STYLE_IDS = [...Object.keys(MATH), 'fullwidth', 'smallCaps', 'superscript', 'subscript', 'upsideDown', ...Object.keys(COMBINING)];

export function styleText(text: string, style: string): string {
  if (MATH[style]) return mapMath(text, MATH[style]);
  switch (style) {
    case 'fullwidth':
      return [...text].map((c) => (c === ' ' ? '　' : c >= '!' && c <= '~' ? String.fromCharCode(c.charCodeAt(0) + 0xfee0) : c)).join('');
    case 'smallCaps':
      return [...text].map((c) => (/[a-z]/i.test(c) ? SMALL_CAPS[c.toLowerCase().charCodeAt(0) - 97] : c)).join('');
    case 'superscript':
      return [...text].map((c) => SUPER[c] ?? SUPER[c.toLowerCase()] ?? c).join('');
    case 'subscript':
      return [...text].map((c) => SUB[c] ?? SUB[c.toLowerCase()] ?? c).join('');
    case 'upsideDown':
      return [...text].reverse().map((c) => UPSIDE[c] ?? c).join('');
    default: {
      const comb = COMBINING[style];
      return comb ? [...text].map((c) => (c === '\n' ? c : c + comb.mark)).join('') : text;
    }
  }
}

const UNFLIP = new Map<string, string>();
for (const [k, v] of Object.entries(UPSIDE)) if (!UNFLIP.has(v) && k !== v) UNFLIP.set(v, k);
const REVERSE = new Map<string, string>();
// Black circled / squared letters have no NFKC mapping, so list them.
for (const base of [0x1f130, 0x1f150, 0x1f170]) for (let i = 0; i < 26; i++) REVERSE.set(String.fromCodePoint(base + i), String.fromCharCode(65 + i));
[...SMALL_CAPS].forEach((c, i) => REVERSE.set(c, String.fromCharCode(97 + i)));
for (const [k, v] of [...Object.entries(SUPER), ...Object.entries(SUB)]) REVERSE.set(v, k);

/** Turn styled text back into plain letters. */
export function toPlain(text: string): string {
  const flipped = /[ɐɔǝɟƃɥᴉɹʇʌʍʎ∀ƆƎℲ⅁˥ԀꓤꓭꓷꓘΛ⅄⊥∩]/.test(text);
  let s = text.replace(/[̶̸̲̳]/g, '').normalize('NFKC');
  if (flipped) s = [...s].reverse().map((c) => UNFLIP.get(c) ?? c).join('');
  s = [...s].map((c) => REVERSE.get(c) ?? c).join('');
  return s.replace(/　/g, ' ');
}

function label(style: string): string {
  if (MATH[style]) return MATH[style].label;
  return (
    { fullwidth: 'Full-width', smallCaps: 'Small caps', superscript: 'Superscript', subscript: 'Subscript', upsideDown: 'Upside down' }[style] ??
    COMBINING[style]?.label ??
    style
  );
}

const tool: TextToolDefinition = {
  id: 'unicode-fonts',
  name: 'Fancy Text Generator',
  category: 'Characters & Symbols',
  description:
    'Write text in Unicode “fonts” that work anywhere you can paste text (social posts, chat, names): bold, italic, script, gothic, outline, monospace, circled, squared, full-width, small caps, super/subscript, upside down, strikethrough, underline. Or turn such text back into plain letters.',
  keywords: ['Fancy Text / Unicode Fonts (𝐁𝐨𝐥𝐝, 𝘐𝘵𝘢𝘭𝘪𝘤, 𝓢𝓬𝓻𝓲𝓹𝓽)', 'fancy text', 'unicode fonts', 'bold text', 'italic text', 'cursive', 'strikethrough text', 'upside down text', 'small caps', 'instagram fonts', 'linkedin bold', 'superscript', 'plain text from fancy'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'compact',
  inputPlaceholder: 'Hello World 123',
  options: [
    {
      id: 'style',
      label: 'Style',
      type: 'select',
      defaultValue: 'all',
      choices: [{ value: 'all', label: 'Show all styles' }, { value: 'plain', label: 'Back to plain text' }, ...STYLE_IDS.map((s) => ({ value: s, label: label(s) }))],
    },
  ],
  examples: [
    { label: 'Hello', input: 'Hello World 2026' },
    { label: 'Back to plain', input: '𝐁𝐨𝐥𝐝 𝘪𝘵𝘢𝘭𝘪𝘤 Ⓒⓘⓡⓒⓛⓔ ꜱᴍᴀʟʟ S̶t̶r̶i̶k̶e̶', options: { style: 'plain' } },
  ],
  reference: [
    {
      title: 'Good to know',
      rows: [
        ['These are real Unicode characters, not a font: they paste anywhere, but search engines and screen readers may read them letter by letter or skip them.'],
        ['Some letters have no styled version in Unicode (e.g. most subscript letters), so they stay plain.'],
        ['“Back to plain text” reverses all styles here, including upside down and small caps.'],
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const style = String(options.style ?? 'all');
    if (style === 'plain') return { output: toPlain(input) };
    if (style !== 'all') return { output: styleText(input, style) };
    const width = Math.max(...STYLE_IDS.map((s) => label(s).length));
    return { output: STYLE_IDS.map((s) => `${label(s).padEnd(width)}  ${styleText(input, s)}`).join('\n') };
  },
};

export default tool;
