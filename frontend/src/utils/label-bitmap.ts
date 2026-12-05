// Images in EPL (GW) and TSPL (BITMAP). Both send the picture as raw binary bytes right after the command,
// one bit per dot, 0 = black (the opposite of ZPL's ^GF, where 1 = black). The label code is kept as a string
// with one character per byte (0–255); save it with `latin1Bytes`, never as UTF-8.
import { decodeGraphicField } from './zpl';

const HEX = '0123456789ABCDEF';

export interface Bitmap {
  bytesPerRow: number;
  rows: number;
  /** ZPL convention: 1 = black */
  bits: Uint8Array;
}

/** "^GFA,…" (as stored in the label model) → bitmap */
export function gfToBitmap(gf: string): Bitmap {
  const g = decodeGraphicField(gf.replace(/^\^GF/i, ''));
  const bits = new Uint8Array(g.bytesPerRow * g.rows);
  bits.set(g.bits.subarray(0, bits.length));
  return { bytesPerRow: g.bytesPerRow, rows: g.rows, bits };
}

/** bitmap → binary string for GW / BITMAP (inverted: 0 = black) */
export function bitmapToBinary(b: Bitmap): string {
  let s = '';
  for (let i = 0; i < b.bits.length; i++) s += String.fromCharCode(~b.bits[i] & 0xff);
  return s;
}

/** binary string from GW / BITMAP (0 = black) → ^GFA hex data (1 = black) */
export function binaryToGfa(data: string, bytesPerRow: number, rows: number): string {
  const total = bytesPerRow * rows;
  let hex = '';
  for (let i = 0; i < total; i++) {
    const v = ~(i < data.length ? data.charCodeAt(i) : 0xff) & 0xff; // missing bytes print white
    hex += HEX[v >> 4] + HEX[v & 15];
  }
  return `^GFA,${total},${total},${bytesPerRow},${hex}`;
}

/** The label code as bytes: one byte per character (binary image data stays intact). */
export function latin1Bytes(code: string): Uint8Array {
  const out = new Uint8Array(code.length);
  for (let i = 0; i < code.length; i++) out[i] = code.charCodeAt(i) & 0xff;
  return out;
}

const HEADERS = {
  epl: /(^|\n)[ \t]*GW(\d+),(\d+),(\d+),(\d+),/g,
  tspl: /(^|\n)[ \t]*BITMAP[ \t]+(\d+)[ \t]*,[ \t]*(\d+)[ \t]*,[ \t]*(\d+)[ \t]*,[ \t]*(\d+)[ \t]*,[ \t]*(\d+)[ \t]*,/gi,
};

export interface BinaryBlock {
  /** where the binary data starts and ends in the code */
  start: number;
  end: number;
  x: number;
  y: number;
  bytesPerRow: number;
  rows: number;
  mode: number;
}

/** Find GW / BITMAP image data in the code (its length is known from the header, so line breaks inside it are fine). */
export function findBinary(code: string, lang: 'epl' | 'tspl'): BinaryBlock[] {
  const re = new RegExp(HEADERS[lang].source, HEADERS[lang].flags);
  const found: BinaryBlock[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    const [x, y, bpr, rows] = [m[2], m[3], m[4], m[5]].map(Number);
    const start = m.index + m[0].length;
    const end = Math.min(code.length, start + bpr * rows);
    found.push({ start, end, x, y, bytesPerRow: bpr, rows, mode: lang === 'tspl' ? Number(m[6]) : 0 });
    re.lastIndex = end;
  }
  return found;
}

/**
 * Replace each block of binary image data with a one-line hex form ("HEX:…") so line-by-line parsers can read the
 * command. Used before converting EPL / TSPL to ZPL.
 */
export function protectBinary(code: string, lang: 'epl' | 'tspl'): string {
  let out = '';
  let at = 0;
  for (const b of findBinary(code, lang)) {
    out += code.slice(at, b.start) + 'HEX:' + binaryToGfa(code.slice(b.start, b.end), b.bytesPerRow, b.rows).split(',').pop();
    at = b.end;
  }
  return out + code.slice(at);
}

/** The code for showing on screen: binary image data replaced by a short note. */
export function displayCode(code: string, lang: string): string {
  if (lang !== 'epl' && lang !== 'tspl') return code;
  let out = '';
  let at = 0;
  for (const b of findBinary(code, lang)) {
    out += code.slice(at, b.start) + `«${b.end - b.start} bytes of image data»`;
    at = b.end;
  }
  return out + code.slice(at);
}
