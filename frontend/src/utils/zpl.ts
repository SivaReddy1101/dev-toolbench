/**
 * ZPL helpers that do not need a canvas: tokenising, splitting labels, the command
 * reference, the linter, the formatter and the ^GF graphic-field codec.
 */
import { unzlibSync, inflateSync } from 'fflate';

export interface ZplToken {
  /** Command code including prefix, e.g. "^FO", "^A" (fonts), "~DG". */
  code: string;
  /** Everything after the code up to the next command. */
  params: string;
  /** Offsets in the source string (start of the prefix, end exclusive). */
  start: number;
  end: number;
}

/** Commands whose parameter is free text that runs to the next caret. */
const DATA_COMMANDS = new Set(['^FD', '^FV', '^FX', '^SN']);

export function tokenizeZpl(source: string): ZplToken[] {
  const tokens: ZplToken[] = [];
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    if (ch !== '^' && ch !== '~') {
      i++;
      continue;
    }
    const start = i;
    let code: string;
    // ^A is followed directly by the font name (^A0N,30,30 / ^ADN,18,10), so its code is just "^A".
    if (ch === '^' && (source[i + 1] === 'A' || source[i + 1] === 'a')) {
      code = '^A';
      i += 2;
    } else {
      code = (ch + source.slice(i + 1, i + 3)).toUpperCase();
      i += 3;
    }
    const dataCommand = DATA_COMMANDS.has(code);
    let j = i;
    while (j < n) {
      const c = source[j];
      if (c === '^') break;
      if (c === '~' && !dataCommand && /[A-Z]{2}/.test(source.slice(j + 1, j + 3))) break;
      j++;
    }
    tokens.push({ code, params: source.slice(i, j), start, end: j });
    i = j;
  }
  return tokens;
}

export interface ZplLabelBlock {
  zpl: string;
  start: number;
}

/** Split a document into ^XA … ^XZ blocks. Text with no ^XA is treated as one label. */
export function splitLabels(source: string): ZplLabelBlock[] {
  const blocks: ZplLabelBlock[] = [];
  const re = /\^XA[\s\S]*?(\^XZ|$)/gi;
  for (const m of source.matchAll(re)) {
    blocks.push({ zpl: m[0], start: m.index ?? 0 });
  }
  if (!blocks.length && source.trim()) blocks.push({ zpl: source, start: 0 });
  return blocks;
}

export function splitParams(params: string): string[] {
  return params.split(',').map((p) => p.trim());
}

/** Line number (1-based) of a source offset. */
export function lineOf(source: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < source.length; i++) if (source[i] === '\n') line++;
  return line;
}

// ── Command reference ─────────────────────────────────────────────────

export interface ZplCommandDoc {
  code: string;
  name: string;
  description: string;
  params?: string[];
  example?: string;
  /** false = understood but not drawn by the offline preview. */
  previewed?: boolean;
}

const D = (
  code: string,
  name: string,
  description: string,
  params?: string[],
  example?: string,
  previewed = true,
): ZplCommandDoc => ({ code, name, description, params, example, previewed });

export const ZPL_DOCS: ZplCommandDoc[] = [
  D('^XA', 'Start format', 'Starts a label. Every label begins with ^XA.', [], '^XA'),
  D('^XZ', 'End format', 'Ends a label. Every label ends with ^XZ.', [], '^XZ'),
  D('^FO', 'Field origin', 'Sets the top-left corner of the next field, in dots, relative to ^LH.', ['x: dots from the left (0–32000)', 'y: dots from the top (0–32000)', 'z: justification 0 left, 1 right, 2 auto'], '^FO50,100'),
  D('^FT', 'Field typeset', 'Like ^FO but positions text by its baseline and barcodes by their bottom-left corner.', ['x: dots from the left', 'y: dots from the top (baseline)', 'z: justification'], '^FT50,100'),
  D('^FD', 'Field data', 'The text to print, or the data to encode in a barcode. Ends at the next ^ (normally ^FS).', ['data: the data string'], '^FDHello world'),
  D('^FS', 'Field separator', 'Ends a field. Every field (text, barcode, box) should end with ^FS.', [], '^FS'),
  D('^FV', 'Field variable', 'Like ^FD, used for variable data in stored formats.', ['data'], '^FVvariable'),
  D('^FX', 'Comment', 'A comment. Everything up to the next ^ is ignored.', ['text'], '^FXShipping block'),
  D('^A', 'Scalable / bitmap font', 'Chooses the font for the next text field. ^A0 is the scalable font; ^AA–^AH and ^A1–^A9 are bitmap fonts.', ['font name (0, A–Z, 1–9)', 'orientation: N normal, R 90°, I 180°, B 270°', 'h: character height in dots', 'w: character width in dots'], '^A0N,40,40'),
  D('^CF', 'Change default font', 'Sets the font used by text fields that have no ^A.', ['font name', 'h: height in dots', 'w: width in dots'], '^CF0,30'),
  D('^FW', 'Field orientation', 'Default rotation for all following text and barcodes.', ['orientation: N, R, I, B'], '^FWR'),
  D('^FB', 'Field block', 'Wraps text into a block of a fixed width. Use \\& in the data for a line break.', ['w: block width in dots', 'max lines', 'extra space between lines (dots)', 'alignment: L, C, R, J', 'hanging indent'], '^FB400,3,0,C,0'),
  D('^FR', 'Field reverse', 'Prints the field white-on-black where it overlaps black (and black on white).', [], '^FR'),
  D('^FH', 'Field hex', 'Lets ^FD contain hex escapes such as _0D. The default escape character is _.', ['escape character'], '^FH_^FDTotal_3A 10^FS'),
  D('^LH', 'Label home', 'Moves the origin of all following fields.', ['x: dots', 'y: dots'], '^LH20,20'),
  D('^LR', 'Label reverse', 'Y prints every field reversed (as if each had ^FR).', ['Y or N'], '^LRY'),
  D('^PO', 'Print orientation', 'I turns the whole label upside down; N is normal.', ['N or I'], '^POI'),
  D('^PW', 'Print width', 'Width of the printable area in dots. Anything to the right is cut off.', ['width in dots'], '^PW812'),
  D('^LL', 'Label length', 'Label length in dots (the preview uses the label size you choose instead).', ['length in dots'], '^LL1218'),
  D('^GB', 'Graphic box', 'Draws a box or a line. A box as thick as it is wide or tall is filled.', ['w: width in dots', 'h: height in dots', 't: border thickness', 'colour: B black, W white', 'corner rounding 0–8'], '^GB400,200,4,B,0'),
  D('^GC', 'Graphic circle', 'Draws a circle.', ['diameter in dots', 'border thickness', 'colour: B or W'], '^GC100,4,B'),
  D('^GE', 'Graphic ellipse', 'Draws an ellipse.', ['width', 'height', 'border thickness', 'colour'], '^GE200,100,3,B'),
  D('^GD', 'Graphic diagonal line', 'Draws a diagonal line inside a w × h box.', ['width', 'height', 'thickness', 'colour', 'direction: R = /, L = \\'], '^GD100,100,3,B,R'),
  D('^GF', 'Graphic field', 'Prints a bitmap image. "Add image" in this tool creates one for you.', ['format: A hex, B binary, C compressed', 'data byte count', 'total byte count', 'bytes per row', 'data'], '^GFA,8,8,1,FF818181818181FF'),
  D('^BY', 'Bar code defaults', 'Default module (narrow bar) width, wide-to-narrow ratio and height for following barcodes.', ['module width in dots (1–10)', 'wide:narrow ratio (2.0–3.0)', 'bar height in dots'], '^BY3,2,100'),
  D('^BC', 'Code 128', 'Code 128 barcode, the usual choice for shipping and SKUs.', ['orientation', 'height in dots', 'print text below: Y/N', 'text above: Y/N', 'UCC check digit: Y/N', 'mode: N, U, A, D'], '^BCN,100,Y,N,N'),
  D('^B3', 'Code 39', 'Code 39 barcode (letters, digits, - . $ / + % space).', ['orientation', 'mod-43 check digit Y/N', 'height', 'print text Y/N', 'text above Y/N'], '^B3N,N,100,Y,N'),
  D('^BA', 'Code 93', 'Code 93 barcode.', ['orientation', 'height', 'print text', 'text above', 'check digit'], '^BAN,100,Y,N,N'),
  D('^BE', 'EAN-13', 'EAN-13 retail barcode. Give 12 digits; the check digit is added.', ['orientation', 'height', 'print text', 'text above'], '^BEN,100,Y,N'),
  D('^B8', 'EAN-8', 'EAN-8 barcode. Give 7 digits.', ['orientation', 'height', 'print text', 'text above'], '^B8N,100,Y,N'),
  D('^BU', 'UPC-A', 'UPC-A barcode. Give 11 digits.', ['orientation', 'height', 'print text', 'text above', 'check digit'], '^BUN,100,Y,N,Y'),
  D('^B2', 'Interleaved 2 of 5', 'Numeric barcode with an even number of digits.', ['orientation', 'height', 'print text', 'text above', 'check digit'], '^B2N,100,Y,N,N'),
  D('^BQ', 'QR code', 'QR code. ^FD data starts with error correction (H, Q, M, L) and input mode (A), e.g. ^FDQA,https://…', ['orientation (N)', 'model (2)', 'magnification 1–10 (dots per module)', 'error correction', 'mask'], '^BQN,2,5^FDQA,hello^FS'),
  D('^BX', 'Data Matrix', 'Data Matrix 2D barcode.', ['orientation', 'module size in dots', 'quality (200)', 'columns', 'rows'], '^BXN,6,200'),
  D('^B7', 'PDF417', 'PDF417 stacked 2D barcode (IDs, transport documents).', ['orientation', 'row height in dots', 'security level 0–8', 'columns', 'rows', 'truncate'], '^B7N,8,5,6'),
  D('^CI', 'Character set', 'Selects the character encoding. ^CI28 = UTF-8.', ['set number'], '^CI28', false),
  D('^PQ', 'Print quantity', 'How many copies to print.', ['quantity', 'pause after', 'replicates', 'override'], '^PQ2', false),
  D('^MD', 'Media darkness', 'Adjusts print darkness.', ['-30 to 30'], '^MD10', false),
  D('^PR', 'Print rate', 'Print, slew and backfeed speed.', ['print speed', 'slew speed', 'backfeed speed'], '^PR4', false),
  D('^MN', 'Media tracking', 'Continuous, gap/notch or black-mark media.', ['N, Y, W, M, A'], '^MNY', false),
  D('^MT', 'Media type', 'Thermal transfer (T) or direct thermal (D).', ['T or D'], '^MTD', false),
  D('^MM', 'Print mode', 'Tear-off, peel-off, cutter, etc.', ['T, P, R, A, C, D, F, L, U, K'], '^MMT', false),
  D('^LS', 'Label shift', 'Shifts all fields left or right.', ['dots'], '^LS0', false),
  D('^LT', 'Label top', 'Moves the whole label up or down.', ['dots (-120 to 120)'], '^LT0', false),
  D('^SN', 'Serial number', 'Prints an incrementing number.', ['start value', 'increment', 'leading zeros'], '^SN001,1,Y', false),
  D('^DF', 'Download format', 'Stores the label as a template on the printer.', ['name'], '^DFR:LABEL.ZPL^FS', false),
  D('^XF', 'Recall format', 'Uses a template stored with ^DF.', ['name'], '^XFR:LABEL.ZPL^FS', false),
  D('^FN', 'Field number', 'Variable field number in a stored template.', ['number'], '^FN1', false),
  D('^XG', 'Recall graphic', 'Prints an image stored on the printer.', ['name', 'x magnification', 'y magnification'], '^XGR:LOGO.GRF,1,1^FS', false),
  D('~DG', 'Download graphic', 'Stores an image on the printer.', ['name', 'total bytes', 'bytes per row', 'data'], '~DGR:LOGO.GRF,8,1,FF', false),
  D('^FP', 'Field parameter', 'Vertical or reverse text direction and character gap.', ['H, V or R', 'gap'], '^FPH,0', false),
  D('^TB', 'Text block', 'A text block with a fixed width and height.', ['orientation', 'width', 'height'], '^TBN,300,100', false),
  D('^JM', 'Set dots per mm', 'Halves the resolution on some printers.', ['A or B'], '^JMA', false),
];

export const ZPL_DOC_MAP = new Map(ZPL_DOCS.map((d) => [d.code, d]));

export function docForToken(token: ZplToken): ZplCommandDoc | undefined {
  return ZPL_DOC_MAP.get(token.code);
}

/** The token that contains a caret offset in the editor. */
export function tokenAt(source: string, offset: number): ZplToken | undefined {
  const tokens = tokenizeZpl(source);
  let found: ZplToken | undefined;
  for (const t of tokens) {
    if (t.start <= offset && offset <= t.end) found = t;
    if (t.start > offset) break;
  }
  return found;
}

// ── Formatter ─────────────────────────────────────────────────────────

const FIELD_LEVEL = new Set(['^A', '^FB', '^FR', '^FD', '^FV', '^FS', '^FH', '^FP', '^TB', '^FN', '^SN']);

function isFieldLevel(code: string): boolean {
  if (FIELD_LEVEL.has(code)) return true;
  // graphics and barcodes (but not ^BY, which sets defaults)
  return (/^\^G[BCDEF]$/.test(code) || /^\^B[0-9A-Z]$/.test(code)) && code !== '^BY';
}

/** One field per line (from ^FO/^FT to ^FS); settings and ^XA/^XZ on their own lines. */
export function formatZpl(source: string): string {
  const tokens = tokenizeZpl(source);
  if (!tokens.length) return source.trim();
  const lines: string[] = [];
  let current = '';
  let inField = false;
  const flush = () => {
    if (current.trim()) lines.push(current.trim());
    current = '';
  };
  for (const t of tokens) {
    const text = `${t.code}${t.params.replace(/\s*\n\s*/g, '')}`;
    if (t.code === '^XA' || t.code === '^XZ') {
      flush();
      lines.push(text.trim());
      inField = false;
      continue;
    }
    if (t.code === '^FO' || t.code === '^FT' || t.code === '^FX') {
      flush();
      current = text;
      inField = t.code !== '^FX';
      if (t.code === '^FX') flush();
      continue;
    }
    if (inField && isFieldLevel(t.code)) {
      current += text;
      if (t.code === '^FS') {
        flush();
        inField = false;
      }
      continue;
    }
    if (!inField && isFieldLevel(t.code)) {
      // field without an origin: keep together on one line
      if (current && !current.startsWith('^FO') && !current.startsWith('^FT') && !isFieldLevel(current.slice(0, 3))) flush();
      current += text;
      if (t.code === '^FS') flush();
      continue;
    }
    flush();
    lines.push(text.trim());
    inField = false;
  }
  flush();
  // blank line between labels
  return lines.join('\n').replace(/\^XZ\n\^XA/g, '^XZ\n\n^XA');
}

// ── Linter ────────────────────────────────────────────────────────────

/** Printer settings that do not change how the label looks, so the preview needs no warning. */
const NON_VISUAL = new Set(['^CI', '^PQ', '^MD', '^PR', '^MN', '^MT', '^MM', '^JM']);

export interface LintMessage {
  line: number;
  level: 'warning' | 'info';
  message: string;
}

export function lintZpl(label: string, widthDots: number, heightDots: number, offset = 0, fullSource?: string): LintMessage[] {
  const out: LintMessage[] = [];
  const src = fullSource ?? label;
  const at = (pos: number) => lineOf(src, offset + pos);
  const tokens = tokenizeZpl(label);

  if (!/\^XA/i.test(label)) out.push({ line: at(0), level: 'warning', message: 'Label does not start with ^XA.' });
  if (!/\^XZ/i.test(label)) out.push({ line: at(label.length), level: 'warning', message: 'Label does not end with ^XZ.' });

  let originSet = false;
  let fieldOpen = false;
  let fieldStart = 0;
  let homeX = 0;
  let homeY = 0;
  const seenUnknown = new Set<string>();
  const seenUnpreviewed = new Set<string>();

  for (const t of tokens) {
    const doc = ZPL_DOC_MAP.get(t.code);
    if (!doc) {
      if (!seenUnknown.has(t.code)) {
        seenUnknown.add(t.code);
        out.push({ line: at(t.start), level: 'warning', message: `Unknown command ${t.code}${t.params.slice(0, 12)} — check the spelling.` });
      }
      continue;
    }
    if (doc && doc.previewed === false && !NON_VISUAL.has(t.code) && !seenUnpreviewed.has(t.code)) {
      seenUnpreviewed.add(t.code);
      out.push({ line: at(t.start), level: 'info', message: `${t.code} (${doc.name}) is valid but not shown in this preview.` });
    }
    switch (t.code) {
      case '^LH': {
        const [x, y] = splitParams(t.params).map(Number);
        homeX = Number.isFinite(x) ? x : 0;
        homeY = Number.isFinite(y) ? y : 0;
        break;
      }
      case '^FO':
      case '^FT': {
        if (fieldOpen) out.push({ line: at(fieldStart), level: 'warning', message: 'Field is missing its ^FS before the next ^FO/^FT.' });
        const [x, y] = splitParams(t.params).map(Number);
        const ax = (Number.isFinite(x) ? x : 0) + homeX;
        const ay = (Number.isFinite(y) ? y : 0) + homeY;
        if (ax >= widthDots || ay >= heightDots) {
          out.push({ line: at(t.start), level: 'warning', message: `Field at ${ax},${ay} is outside the ${widthDots}×${heightDots} dot label.` });
        }
        originSet = true;
        fieldOpen = true;
        fieldStart = t.start;
        break;
      }
      case '^FD':
      case '^FV': {
        if (!originSet) out.push({ line: at(t.start), level: 'warning', message: 'Field data without ^FO/^FT: it will print at the top-left corner.' });
        const unresolved = t.params.match(/\{[a-zA-Z0-9_]+\}/);
        if (unresolved) out.push({ line: at(t.start), level: 'info', message: `Template variable ${unresolved[0]} has no value.` });
        break;
      }
      case '^FS':
        fieldOpen = false;
        originSet = false;
        break;
      case '^BY': {
        const w = Number(splitParams(t.params)[0]);
        if (Number.isFinite(w) && (w < 1 || w > 10)) out.push({ line: at(t.start), level: 'warning', message: '^BY module width must be 1–10 dots.' });
        break;
      }
      case '^A': {
        const parts = splitParams(t.params.slice(1));
        const h = Number(parts[1]);
        if (parts[1] && (!Number.isFinite(h) || h < 1)) out.push({ line: at(t.start), level: 'warning', message: `Font height "${parts[1]}" is not a number.` });
        break;
      }
      default:
        break;
    }
  }
  if (fieldOpen) out.push({ line: at(fieldStart), level: 'warning', message: 'Last field is missing ^FS.' });
  return out;
}

// ── ^GF graphic fields ────────────────────────────────────────────────

const HEX = '0123456789ABCDEF';

function hexToBytes(hex: string, total: number): Uint8Array {
  const out = new Uint8Array(total);
  for (let i = 0; i < total && i * 2 + 1 < hex.length + 1; i++) {
    const pair = hex.substr(i * 2, 2).padEnd(2, '0');
    out[i] = parseInt(pair, 16) || 0;
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Expand Zebra "ACS" run-length compressed hex into plain hex. */
export function expandAcsHex(data: string, bytesPerRow: number): string {
  const rowHex = Math.max(1, bytesPerRow * 2);
  const rows: string[] = [];
  let row = '';
  let count = 0;
  const pushRow = (r: string) => {
    rows.push(r);
  };
  for (const ch of data) {
    if (ch >= 'G' && ch <= 'Y') {
      count += ch.charCodeAt(0) - 70; // G = 1
    } else if (ch >= 'g' && ch <= 'z') {
      count += (ch.charCodeAt(0) - 102) * 20; // g = 20
    } else if (/[0-9A-Fa-f]/.test(ch)) {
      row += ch.toUpperCase().repeat(count || 1);
      count = 0;
      while (row.length >= rowHex) {
        pushRow(row.slice(0, rowHex));
        row = row.slice(rowHex);
      }
    } else if (ch === ',') {
      pushRow(row.padEnd(rowHex, '0'));
      row = '';
      count = 0;
    } else if (ch === '!') {
      pushRow(row.padEnd(rowHex, 'F'));
      row = '';
      count = 0;
    } else if (ch === ':') {
      pushRow(rows.length ? rows[rows.length - 1] : '0'.repeat(rowHex));
      row = '';
      count = 0;
    }
  }
  if (row) pushRow(row.padEnd(rowHex, '0'));
  return rows.join('');
}

export interface GraphicField {
  bytesPerRow: number;
  rows: number;
  bits: Uint8Array;
}

/** Decode the parameters of ^GF (after "^GF"). */
export function decodeGraphicField(params: string): GraphicField {
  const m = params.match(/^\s*([ABC])\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,([\s\S]*)$/i);
  if (!m) throw new Error('^GF needs format,byteCount,totalBytes,bytesPerRow,data');
  const format = m[1].toUpperCase();
  const total = Number(m[3]);
  const bytesPerRow = Math.max(1, Number(m[4]));
  const data = m[5].trim();
  let bits: Uint8Array;
  if (format !== 'A') throw new Error(`^GF format ${format} (binary) cannot be previewed; use A (hex).`);
  const z64 = data.match(/^:(Z64|B64):([^:]+)(?::[0-9A-Fa-f]{4})?$/);
  if (z64) {
    const raw = base64ToBytes(z64[2]);
    if (z64[1] === 'Z64') {
      try {
        bits = unzlibSync(raw);
      } catch {
        bits = inflateSync(raw);
      }
    } else {
      bits = raw;
    }
  } else {
    bits = hexToBytes(expandAcsHex(data.replace(/\s+/g, ''), bytesPerRow), total);
  }
  return { bytesPerRow, rows: Math.ceil(total / bytesPerRow), bits };
}

function countCode(n: number): string {
  let out = '';
  while (n >= 400) {
    out += 'z';
    n -= 400;
  }
  if (n >= 20) {
    out += String.fromCharCode(102 + Math.floor(n / 20));
    n %= 20;
  }
  if (n > 0) out += String.fromCharCode(70 + n);
  return out;
}

/** Compress one row of hex with ACS run-length codes. */
function compressRow(hex: string): string {
  if (/^0+$/.test(hex)) return ',';
  if (/^F+$/.test(hex)) return '!';
  const trimmed = hex.replace(/0+$/, '');
  let out = '';
  let i = 0;
  while (i < trimmed.length) {
    let j = i;
    while (j < trimmed.length && trimmed[j] === trimmed[i]) j++;
    const run = j - i;
    out += run > 1 ? countCode(run) + trimmed[i] : trimmed[i];
    i = j;
  }
  return trimmed.length < hex.length ? `${out},` : out;
}

/**
 * Convert RGBA pixels to a ^GFA command. Pixels darker than the threshold (0–255) print black.
 * Transparent pixels print white.
 */
export function imageToGfa(rgba: Uint8ClampedArray, width: number, height: number, threshold = 128, compress = true): string {
  const bytesPerRow = Math.ceil(width / 8);
  const total = bytesPerRow * height;
  const rows: string[] = [];
  for (let y = 0; y < height; y++) {
    let rowHex = '';
    for (let bx = 0; bx < bytesPerRow; bx++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = bx * 8 + bit;
        if (x >= width) continue;
        const p = (y * width + x) * 4;
        const alpha = rgba[p + 3] / 255;
        const lum = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) * alpha + 255 * (1 - alpha);
        if (lum < threshold) byte |= 0x80 >> bit;
      }
      rowHex += HEX[byte >> 4] + HEX[byte & 15];
    }
    rows.push(rowHex);
  }
  let data: string;
  if (compress) {
    data = rows.map((r, i) => (i > 0 && r === rows[i - 1] ? ':' : compressRow(r))).join('');
  } else {
    data = rows.join('');
  }
  return `^GFA,${total},${total},${bytesPerRow},${data}`;
}

/** Replace ^FH escapes (e.g. _0D) in field data. */
export function applyFieldHex(data: string, indicator: string): string {
  const esc = indicator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return data.replace(new RegExp(`${esc}([0-9A-Fa-f]{2})`, 'g'), (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

/** GS1 (EAN/UPC) check digit: weights 3,1,3,… from the rightmost digit. */
export function gs1CheckDigit(digits: string): string {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return String((10 - (sum % 10)) % 10);
}
