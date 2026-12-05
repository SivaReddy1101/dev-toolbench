// Open and save text files without changing their encoding or line endings.

export type TextEncodingName = 'UTF-8' | 'UTF-16LE' | 'UTF-16BE' | 'windows-1252';
export type LineEnding = 'LF' | 'CRLF' | 'CR';

export interface TextFileInfo {
  encoding: TextEncodingName;
  /** the file started with a byte-order mark */
  bom: boolean;
  /** the most common line ending in the file ('LF' when there are no line breaks) */
  eol: LineEnding;
  /** more than one kind of line ending was found */
  mixedEol: boolean;
}

export interface DecodedText extends TextFileInfo {
  /** the text with line breaks as \n, the way text boxes hold it */
  text: string;
}

/** windows-1252 code points for bytes 0x80–0x9F (the rest equal Latin-1); undefined bytes map to themselves */
const CP1252 = [
  0x20ac, 0x81, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x8d, 0x017d, 0x8f, 0x90, 0x2018, 0x2019, 0x201c,
  0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x9d, 0x017e, 0x0178,
];

function declaredEncoding(bytes: Uint8Array): string | null {
  // <?xml ... encoding="..."?> or <meta charset="..."> near the start, read as ASCII
  const head = String.fromCharCode(...bytes.subarray(0, 1024));
  const m = /^<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/i.exec(head.replace(/^﻿/, '')) ?? /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head);
  return m ? m[1].toLowerCase() : null;
}

function lineEndings(text: string): { eol: LineEnding; mixed: boolean } {
  const crlf = (text.match(/\r\n/g) ?? []).length;
  const cr = (text.match(/\r(?!\n)/g) ?? []).length;
  const lf = (text.match(/(?<!\r)\n/g) ?? []).length;
  const kinds = [crlf, cr, lf].filter((n) => n > 0).length;
  const eol: LineEnding = crlf >= lf && crlf >= cr && crlf > 0 ? 'CRLF' : cr > lf ? 'CR' : 'LF';
  return { eol, mixed: kinds > 1 };
}

export function decodeText(buffer: ArrayBuffer | Uint8Array): DecodedText {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let encoding: TextEncodingName = 'UTF-8';
  let bom = false;
  let start = 0;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    bom = true;
    start = 3;
  } else if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    encoding = 'UTF-16LE';
    bom = true;
    start = 2;
  } else if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    encoding = 'UTF-16BE';
    bom = true;
    start = 2;
  } else if (bytes.length >= 4 && bytes[0] === 0x3c && bytes[1] === 0 && bytes[2] === 0x3f && bytes[3] === 0) {
    encoding = 'UTF-16LE'; // "<?" without a BOM
  } else if (bytes.length >= 4 && bytes[0] === 0 && bytes[1] === 0x3c && bytes[2] === 0 && bytes[3] === 0x3f) {
    encoding = 'UTF-16BE';
  } else {
    const declared = declaredEncoding(bytes);
    if (declared && /^(windows-1252|cp1252|iso-8859-1|latin-?1|us-ascii)$/.test(declared)) encoding = 'windows-1252';
    else {
      try {
        new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        encoding = 'windows-1252'; // not valid UTF-8: the usual Windows "ANSI" code page
      }
    }
  }
  const raw = new TextDecoder(encoding.toLowerCase(), { ignoreBOM: true }).decode(bytes.subarray(start));
  const { eol, mixed } = lineEndings(raw);
  return { text: raw.replace(/\r\n?/g, '\n'), encoding, bom, eol, mixedEol: mixed };
}

/** Encode `text` (with \n line breaks) back the way the original file was stored. */
export function encodeText(text: string, info: Pick<TextFileInfo, 'encoding' | 'bom' | 'eol'>): Uint8Array {
  const body = text.replace(/\r\n?/g, '\n').replace(/\n/g, info.eol === 'CRLF' ? '\r\n' : info.eol === 'CR' ? '\r' : '\n');
  if (info.encoding === 'UTF-8') {
    const b = new TextEncoder().encode(body);
    if (!info.bom) return b;
    const out = new Uint8Array(b.length + 3);
    out.set([0xef, 0xbb, 0xbf]);
    out.set(b, 3);
    return out;
  }
  if (info.encoding === 'windows-1252') {
    const out = new Uint8Array(body.length);
    for (let i = 0; i < body.length; i++) {
      const c = body.charCodeAt(i);
      if (c < 0x80 || (c >= 0xa0 && c <= 0xff)) out[i] = c;
      else {
        const j = CP1252.indexOf(c);
        out[i] = j >= 0 ? 0x80 + j : 0x3f; // '?' for characters the code page cannot store
      }
    }
    return out;
  }
  const be = info.encoding === 'UTF-16BE';
  const out = new Uint8Array((body.length + (info.bom ? 1 : 0)) * 2);
  const view = new DataView(out.buffer);
  let at = 0;
  if (info.bom) {
    view.setUint16(0, 0xfeff, !be);
    at = 2;
  }
  for (let i = 0; i < body.length; i++, at += 2) view.setUint16(at, body.charCodeAt(i), !be);
  return out;
}

/** Characters in `text` that windows-1252 cannot store (they would be saved as "?"). */
export function unstorable(text: string, encoding: TextEncodingName): string[] {
  if (encoding !== 'windows-1252') return [];
  const bad = new Set<string>();
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (!(c < 0x80 || (c >= 0xa0 && c <= 0xff) || CP1252.includes(c))) bad.add(ch);
  }
  return [...bad];
}

export async function readTextFile(file: Blob): Promise<DecodedText> {
  return decodeText(await file.arrayBuffer());
}

export const describeFormat = (f: TextFileInfo) => `${f.encoding === 'windows-1252' ? 'Windows-1252' : f.encoding}${f.bom ? ' with BOM' : ''} · ${f.mixedEol ? `mixed line endings (saves as ${f.eol})` : f.eol}`;
