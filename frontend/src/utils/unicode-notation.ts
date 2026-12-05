/**
 * One character written in every notation developers meet (HTML, CSS, JS, Python, Java/C#, URL, UTF-8…),
 * and the reverse: read text that mixes any of those notations back into characters.
 */
import { CODE_TO_ENTITY, ENTITY_TO_CODE } from '../data/html-entity-names';

const hex = (n: number, pad = 4) => n.toString(16).toUpperCase().padStart(pad, '0');

export function utf8Bytes(ch: string): number[] {
  return [...new TextEncoder().encode(ch)];
}

export function utf16Units(ch: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < ch.length; i++) out.push(ch.charCodeAt(i));
  return out;
}

export type NotationId =
  | 'codepoint'
  | 'decimal'
  | 'html-named'
  | 'html-dec'
  | 'html-hex'
  | 'css'
  | 'js'
  | 'js-es6'
  | 'python'
  | 'java'
  | 'c'
  | 'url'
  | 'utf8-hex'
  | 'utf16-hex'
  | 'utf32-hex'
  | 'binary';

export interface Notation {
  id: NotationId;
  label: string;
  /** Where you would write it. */
  where: string;
}

export const NOTATIONS: Notation[] = [
  { id: 'codepoint', label: 'Unicode code point', where: 'Standard name for the character' },
  { id: 'decimal', label: 'Decimal', where: 'Alt codes, databases, CHAR()/CHR()' },
  { id: 'html-named', label: 'HTML named entity', where: 'HTML / XML (named)' },
  { id: 'html-dec', label: 'HTML decimal', where: 'HTML / XML' },
  { id: 'html-hex', label: 'HTML hex', where: 'HTML / XML' },
  { id: 'css', label: 'CSS', where: 'CSS content: "…"' },
  { id: 'js', label: 'JavaScript / JSON', where: 'JS, TS, JSON strings' },
  { id: 'js-es6', label: 'JavaScript ES6', where: 'Modern JS strings' },
  { id: 'python', label: 'Python', where: 'Python strings' },
  { id: 'java', label: 'Java / C# / Kotlin', where: 'UTF-16 escapes' },
  { id: 'c', label: 'C / C++ / Go / Rust', where: 'Rust: \\u{…}, Go/C++: \\u / \\U' },
  { id: 'url', label: 'URL (percent-encoded)', where: 'Links, query strings' },
  { id: 'utf8-hex', label: 'UTF-8 bytes', where: 'Files, network, most text on disk' },
  { id: 'utf16-hex', label: 'UTF-16 units', where: 'Windows, Java, JavaScript memory' },
  { id: 'utf32-hex', label: 'UTF-32', where: 'One 4-byte unit per character' },
  { id: 'binary', label: 'Binary (UTF-8)', where: 'Bits of the UTF-8 bytes' },
];

/** Write one character (a single code point) in the given notation. */
export function writeAs(ch: string, id: NotationId): string {
  const cp = ch.codePointAt(0) ?? 0;
  const units = utf16Units(ch);
  const bytes = utf8Bytes(ch);
  switch (id) {
    case 'codepoint':
      return `U+${hex(cp)}`;
    case 'decimal':
      return String(cp);
    case 'html-named': {
      const name = CODE_TO_ENTITY.get(cp);
      return name ? `&${name};` : '';
    }
    case 'html-dec':
      return `&#${cp};`;
    case 'html-hex':
      return `&#x${hex(cp, 1)};`;
    case 'css':
      return `\\${hex(cp, 1)}`;
    case 'js':
      return units.map((u) => `\\u${hex(u)}`).join('');
    case 'js-es6':
      return `\\u{${hex(cp, 1)}}`;
    case 'python':
      return cp <= 0xff ? `\\x${hex(cp, 2).toLowerCase()}` : cp <= 0xffff ? `\\u${hex(cp).toLowerCase()}` : `\\U${hex(cp, 8).toLowerCase()}`;
    case 'java':
      return units.map((u) => `\\u${hex(u)}`).join('');
    case 'c':
      return cp <= 0xffff ? `\\u${hex(cp)}` : `\\U${hex(cp, 8)}`;
    case 'url':
      return bytes.map((b) => `%${hex(b, 2)}`).join('');
    case 'utf8-hex':
      return bytes.map((b) => hex(b, 2)).join(' ');
    case 'utf16-hex':
      return units.map((u) => hex(u)).join(' ');
    case 'utf32-hex':
      return hex(cp, 8);
    case 'binary':
      return bytes.map((b) => b.toString(2).padStart(8, '0')).join(' ');
  }
}

/** Every notation for one character. */
export function allNotations(ch: string): { notation: Notation; value: string }[] {
  return NOTATIONS.map((n) => ({ notation: n, value: writeAs(ch, n.id) })).filter((x) => x.value);
}

/** Encode a whole text in one notation. ASCII letters/digits can be kept as they are. */
export function encodeText(text: string, id: NotationId, keepAscii: boolean): string {
  const joinWith = ['codepoint', 'decimal', 'utf8-hex', 'utf16-hex', 'utf32-hex', 'binary'].includes(id) ? ' ' : '';
  const parts: string[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (keepAscii && cp >= 32 && cp < 127 && !(id.startsWith('html') && '&<>"\''.includes(ch)) && !(id === 'url' && !/[A-Za-z0-9\-._~]/.test(ch))) {
      parts.push(ch);
      continue;
    }
    if (ch === '\n' && keepAscii) {
      parts.push('\n');
      continue;
    }
    const v = writeAs(ch, id);
    parts.push(v || writeAs(ch, 'html-dec'));
  }
  return parts.join(joinWith);
}

/** Pairs of surrogates written as two \uXXXX escapes become one character. */
function fromUnits(units: number[]): string {
  return String.fromCharCode(...units);
}

export interface DecodeOptions {
  /** Read CSS escapes like \26 (off by default: "\b" in normal text would otherwise be read as hex). */
  css?: boolean;
  /** Read U+XXXX. */
  codepoints?: boolean;
}

/**
 * Read text containing any mix of: &name; &#38; &#x26; & \u{1F600} \U0001F600 \x26 %26 (UTF-8 runs) U+0026,
 * and optionally CSS \26. Returns the decoded text and how many escapes were read.
 */
export function decodeAny(input: string, opts: DecodeOptions = {}): { text: string; count: number; unknown: string[] } {
  let count = 0;
  const unknown: string[] = [];
  let s = input;

  // percent-encoded UTF-8 runs first (so %E2%80%A2 becomes one character)
  s = s.replace(/(?:%[0-9A-Fa-f]{2})+/g, (run) => {
    const bytes = run.match(/%([0-9A-Fa-f]{2})/g)!.map((p) => parseInt(p.slice(1), 16));
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
      count += bytes.length;
      return text;
    } catch {
      return run;
    }
  });

  const parts = [
    '&#[xX]([0-9A-Fa-f]{1,6});', // 1 html hex
    '&#(\\d{1,7});', // 2 html dec
    '&([A-Za-z][A-Za-z0-9]{1,31});', // 3 html named
    '\\\\u\\{([0-9A-Fa-f]{1,6})\\}', // 4 es6
    '((?:\\\\u[0-9A-Fa-f]{4})+)', // 5 utf-16 escape run
    '\\\\U([0-9A-Fa-f]{8})', // 6 python/c \U
    '\\\\x([0-9A-Fa-f]{2})', // 7 \x
    opts.codepoints !== false ? '[Uu]\\+([0-9A-Fa-f]{4,6})' : '(?!)', // 8 U+
    opts.css ? '\\\\([0-9A-Fa-f]{1,6}) ?' : '(?!)', // 9 css
  ];
  const re = new RegExp(parts.join('|'), 'g');
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff);

  s = s.replace(re, (whole, hx, dec, name, es6, run, big, x2, uplus, css) => {
    let cp: number | undefined;
    if (hx) cp = parseInt(hx, 16);
    else if (dec) cp = parseInt(dec, 10);
    else if (name) {
      cp = ENTITY_TO_CODE[name];
      if (cp === undefined) {
        unknown.push(whole);
        return whole;
      }
    } else if (es6) cp = parseInt(es6, 16);
    else if (run) {
      const units = run.match(/\\u([0-9A-Fa-f]{4})/g)!.map((u: string) => parseInt(u.slice(2), 16));
      count += units.length;
      return fromUnits(units);
    } else if (big) cp = parseInt(big, 16);
    else if (x2) cp = parseInt(x2, 16);
    else if (uplus) cp = parseInt(uplus, 16);
    else if (css) cp = parseInt(css, 16);
    if (cp === undefined || !valid(cp)) {
      unknown.push(whole);
      return whole;
    }
    count++;
    return String.fromCodePoint(cp);
  });
  return { text: s, count, unknown };
}

/** Friendly description of a character's type. */
export function charCategory(ch: string): string {
  const tests: [RegExp, string][] = [
    [/\p{Lu}/u, 'Uppercase letter'],
    [/\p{Ll}/u, 'Lowercase letter'],
    [/\p{L}/u, 'Letter'],
    [/\p{Nd}/u, 'Digit'],
    [/\p{N}/u, 'Number'],
    [/\p{Zs}/u, 'Space'],
    [/\p{Cc}/u, 'Control character'],
    [/\p{Cf}/u, 'Invisible formatting character'],
    [/\p{Extended_Pictographic}/u, 'Emoji / pictograph'],
    [/\p{Sc}/u, 'Currency symbol'],
    [/\p{Sm}/u, 'Maths symbol'],
    [/\p{P}/u, 'Punctuation'],
    [/\p{M}/u, 'Combining mark (accent)'],
    [/\p{S}/u, 'Symbol'],
  ];
  return tests.find(([re]) => re.test(ch))?.[1] ?? 'Other';
}
