/**
 * Translate EPL2 (Zebra/Eltron) and TSPL (TSC) label code into ZPL, so the one ZPL renderer can
 * preview all three. Covers the common drawing commands; others are reported, not drawn.
 */

import { protectBinary } from './label-bitmap';

export type LabelLanguage = 'zpl' | 'epl' | 'tspl';

export interface ConvertResult {
  zpl: string;
  warnings: string[];
}

export interface ConvertOptions {
  /** Render EPL2 fonts 1-5 and TSPL bitmap fonts 1-8 using ZPL monospace ^AD instead of proportional ^A0. */
  monospaceBitmap?: boolean;
}

export function detectLanguage(src: string): LabelLanguage {
  if (/\^XA/i.test(src)) return 'zpl';
  if (/^\s*(SIZE|CLS|TEXT|BARCODE|QRCODE|PRINT\s+\d|GAP|DIRECTION)\b/im.test(src)) return 'tspl';
  if (/^\s*(N|q\d+|Q\d+,|A\d+,\d+,|B\d+,\d+,|LO\d+,|X\d+,|P\d+)\s*/m.test(src)) return 'epl';
  return 'zpl';
}

/** Split a comma list, keeping "quoted, strings" together. */
function args(s: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q && c === '\\' && i + 1 < s.length) {
      cur += c + s[i + 1];
      i++;
    } else if (c === '"') {
      q = !q;
      cur += c;
    } else if (c === ',' && !q) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim() || out.length) out.push(cur.trim());
  return out;
}

// TSPL writes a quote inside text as \["]; EPL as \"
const unquote = (s = '') => (s.startsWith('"') && s.endsWith('"') && s.length >= 2 ? s.slice(1, -1).replace(/\\\["\]/g, '"').replace(/\\(["\\])/g, '$1') : s);
/** Make text safe in a ZPL ^FD (escape ^ and ~ with ^FH hex). */
function fd(text: string): string {
  if (!/[\^~]/.test(text)) return `^FD${text}^FS`;
  // escape with ^FH, leaving {variables} as they are
  const enc = text
    .split(/(\{[a-zA-Z0-9_]+\})/)
    .map((p, i) => (i % 2 ? p : p.replace(/[\^~_]/g, (c) => `_${c.charCodeAt(0).toString(16).toUpperCase()}`)))
    .join('');
  return `^FH_^FD${enc}^FS`;
}
const n = (s: string | undefined, d = 0) => {
  const v = Number(String(s ?? '').trim());
  return Number.isFinite(v) ? v : d;
};
/**
 * EPL/TSPL bitmap fonts are given as a character cell (e.g. 12×20 dots). ZPL's scalable ^A0 font advances
 * about 0.6 × its width per character, so a cell width w is drawn as ^A0 width w / 0.6.
 */
export const BITMAP_ADVANCE = 0.6;
export const bitmapWidth = (cellWidth: number) => Math.round(cellWidth / BITMAP_ADVANCE);
const rotEpl = (r: string) => (['N', 'R', 'I', 'B'][n(r) % 4] ?? 'N');
const rotDeg = (r: string) => ({ 0: 'N', 90: 'R', 180: 'I', 270: 'B' } as Record<number, string>)[n(r)] ?? 'N';

// ─── EPL2 ──────────────────────────────────────────────────────────────

const EPL_FONTS: Record<string, [number, number]> = { '1': [8, 12], '2': [10, 16], '3': [12, 20], '4': [14, 24], '5': [32, 48] };

function eplBarcode(type: string, o: string, h: number, human: boolean): string | null {
  const f = human ? 'Y' : 'N';
  const t = type.toUpperCase();
  if (t === '1' || t === '1A' || t === '1B' || t === '1C' || t === '1E') return `^BC${o},${h},${f},N,N`;
  if (t === '3' || t === '3C') return `^B3${o},${t === '3C' ? 'Y' : 'N'},${h},${f},N`;
  if (t === 'E30' || t === 'E32' || t === 'E35') return `^BE${o},${h},${f},N`;
  if (t === 'E80' || t === 'E82' || t === 'E85') return `^B8${o},${h},${f},N`;
  if (t === 'UA0' || t === 'UA2' || t === 'UA5') return `^BU${o},${h},${f},N,Y`;
  if (t === '2' || t === '2C') return `^B2${o},${h},${f},N,${t === '2C' ? 'Y' : 'N'}`;
  if (t === '9') return `^BA${o},${h},${f},N,N`;
  return null;
}

export function eplToZpl(src: string, options: ConvertOptions = {}): ConvertResult {
  const warnings: string[] = [];
  const labels: string[] = [];
  let body: string[] = [];
  let head: string[] = [];
  let started = false;
  const flush = (qty = 1) => {
    if (!started && !body.length) return;
    labels.push(['^XA', ...head, ...body, qty > 1 ? `^PQ${qty}` : '', '^XZ'].filter(Boolean).join('\n'));
    body = [];
    started = false;
  };
  // GW image data is binary and may contain line breaks: turn it into one hex line first
  protectBinary(src, 'epl').split(/\r?\n/).forEach((raw, li) => {
    const line = raw.trim();
    if (!line || line.startsWith(';')) return;
    const m = line.match(/^([A-Za-z]{1,2})(.*)$/);
    if (!m) return;
    let [, cmd, rest] = m;
    // single-letter commands take numbers right after the letter (A50,…); two-letter ones are LO/LE/LW/ZB/ZT
    if (cmd.length === 2 && !['LO', 'LE', 'LW', 'ZB', 'ZT', 'JF', 'JB', 'OD', 'EI', 'GW', 'GG'].includes(cmd)) {
      rest = cmd[1] + rest;
      cmd = cmd[0];
    }
    const a = args(rest);
    switch (cmd) {
      case 'GW': {
        const [x, y, bpr, rows, data] = a;
        const hex = (data ?? '').replace(/^HEX:/, '');
        const total = n(bpr) * n(rows);
        if (total > 0) body.push(`^FO${n(x)},${n(y)}^GFA,${total},${total},${n(bpr)},${hex}^FS`);
        break;
      }
      case 'N':
        if (started || body.length) flush();
        started = true;
        break;
      case 'q':
        head = head.filter((h) => !h.startsWith('^PW'));
        head.push(`^PW${n(a[0])}`);
        break;
      case 'Q':
        head = head.filter((h) => !h.startsWith('^LL'));
        head.push(`^LL${n(a[0])}`);
        break;
      case 'R':
        head = head.filter((h) => !h.startsWith('^LH'));
        head.push(`^LH${n(a[0])},${n(a[1])}`);
        break;
      case 'ZB':
        head = head.filter((h) => !h.startsWith('^PO'));
        head.push('^POI');
        break;
      case 'ZT':
        head = head.filter((h) => !h.startsWith('^PO'));
        break;
      case 'A': {
        const [x, y, r, font, hm, vm, rev, data] = a;
        const [fw, fh] = EPL_FONTS[font] ?? [12, 20];
        if (!EPL_FONTS[font]) warnings.push(`Line ${li + 1}: EPL font "${font}" shown with a standard font.`);
        const hScale = Math.max(1, n(hm, 1));
        const vScale = Math.max(1, n(vm, 1));
        if (rev === 'R') {
          // EPL reverse prints the text cells black with white text: draw the black cells, then XOR the text
          const len = unquote(data).length * fw * hScale;
          const tall = fh * vScale;
          const side = n(r) % 2 === 1;
          body.push(`^FO${n(x)},${n(y)}^GB${side ? tall : len},${side ? len : tall},${tall}^FS`);
        }
        const zplFont = options.monospaceBitmap ? 'D' : '0';
        const charW = options.monospaceBitmap ? fw * hScale : bitmapWidth(fw * hScale);
        body.push(`^FO${n(x)},${n(y)}^A${zplFont}${rotEpl(r)},${fh * vScale},${charW}${rev === 'R' ? '^FR' : ''}${fd(unquote(data))}`);
        break;
      }
      case 'B': {
        const [x, y, r, type, narrow, wide, h, human, data] = a;
        const o = rotEpl(r);
        const bc = eplBarcode(type, o, n(h, 50), human === 'B');
        if (!bc) {
          warnings.push(`Line ${li + 1}: EPL barcode type "${type}" is not drawn.`);
          break;
        }
        const ratio = Math.min(3, Math.max(2, n(wide, 2) / Math.max(1, n(narrow, 1))));
        body.push(`^FO${n(x)},${n(y)}^BY${Math.max(1, n(narrow, 2))},${ratio.toFixed(1)},${n(h, 50)}${bc}${fd(unquote(data))}`);
        break;
      }
      case 'b': {
        const [x, y, type, ...opts] = a;
        const data = unquote(opts.pop() ?? '');
        const t = (type ?? '').toUpperCase();
        if (t === 'Q') {
          const s = n(opts.find((o) => /^s\d+/i.test(o))?.slice(1), 3);
          const e = (opts.find((o) => /^e[LMQH]/i.test(o))?.slice(1) ?? 'M').toUpperCase();
          body.push(`^FO${n(x)},${n(y)}^BQN,2,${Math.min(10, Math.max(1, s))}^FD${e}A,${data}^FS`);
        } else if (t === 'D') {
          body.push(`^FO${n(x)},${n(y)}^BXN,6,200^FD${data}^FS`);
        } else if (t === 'P') {
          body.push(`^FO${n(x)},${n(y)}^B7N,10,0,,,N^FD${data}^FS`);
        } else warnings.push(`Line ${li + 1}: EPL 2D barcode "${type}" is not drawn.`);
        break;
      }
      case 'LO':
      case 'LW':
      case 'LE': {
        const [x, y, w, h] = a.map((v) => n(v));
        // LO black, LW white (erase), LE reverse (XOR)
        // ^FR must come before ^GB: the box is drawn as soon as ^GB is read
        body.push(`^FO${x},${y}${cmd === 'LE' ? '^FR' : ''}^GB${w},${h},${Math.min(w, h)}${cmd === 'LW' ? ',W' : ''}^FS`);
        break;
      }
      case 'X': {
        const [x1, y1, t, x2, y2] = a.map((v) => n(v));
        body.push(`^FO${Math.min(x1, x2)},${Math.min(y1, y2)}^GB${Math.abs(x2 - x1)},${Math.abs(y2 - y1)},${t}^FS`);
        break;
      }
      case 'P':
        flush(n(a[0], 1));
        break;
      case 'I':
      case 'S':
      case 'D':
      case 'O':
      case 'JF':
      case 'JB':
      case 'OD':
      case 'U':
        break; // settings that do not change the drawing
      default:
        warnings.push(`Line ${li + 1}: EPL command "${cmd}" is not drawn.`);
    }
  });
  flush();
  return { zpl: labels.join('\n\n'), warnings };
}

// ─── TSPL ──────────────────────────────────────────────────────────────

const TSPL_FONTS: Record<string, [number, number]> = { '1': [8, 12], '2': [12, 20], '3': [16, 24], '4': [24, 32], '5': [32, 48], '6': [14, 19], '7': [21, 27], '8': [14, 25] };

function tsplBarcode(type: string, o: string, h: number, human: number): string | null {
  const f = human ? 'Y' : 'N';
  const t = type.toUpperCase();
  if (t === '128' || t === '128M' || t === 'EAN128') return `^BC${o},${h},${f},N,N${t === 'EAN128' ? ',D' : ''}`;
  if (t === '39' || t === '39C' || t === '39S') return `^B3${o},${t === '39C' ? 'Y' : 'N'},${h},${f},N`;
  if (t === '93') return `^BA${o},${h},${f},N,N`;
  if (t === 'EAN13' || t === 'EAN13+2' || t === 'EAN13+5') return `^BE${o},${h},${f},N`;
  if (t === 'EAN8') return `^B8${o},${h},${f},N`;
  if (t === 'UPCA') return `^BU${o},${h},${f},N,Y`;
  if (t === '25' || t === '25C') return `^B2${o},${h},${f},N,${t === '25C' ? 'Y' : 'N'}`;
  return null;
}

export function tsplToZpl(src: string, dpmm = 8, options: ConvertOptions = {}): ConvertResult {
  const warnings: string[] = [];
  const labels: string[] = [];
  const dpi = dpmm * 25.4;
  let head: string[] = [];
  let body: string[] = [];
  const toDots = (v: string) => {
    const t = v.trim().toLowerCase();
    const num = parseFloat(t);
    if (!Number.isFinite(num)) return 0;
    if (t.endsWith('mm')) return Math.round(num * dpmm);
    if (t.endsWith('dot')) return Math.round(num);
    return Math.round(num * dpi); // inches by default
  };
  const flush = (qty = 1) => {
    if (!body.length) return;
    labels.push(['^XA', ...head, ...body, qty > 1 ? `^PQ${qty}` : '', '^XZ'].filter(Boolean).join('\n'));
    body = [];
  };
  protectBinary(src, 'tspl').split(/\r?\n/).forEach((raw, li) => {
    const line = raw.trim();
    if (!line || /^(REM|;)/i.test(line)) return;
    const m = line.match(/^([A-Za-z]+)\s*(.*)$/);
    if (!m) return;
    const cmd = m[1].toUpperCase();
    const a = args(m[2]);
    switch (cmd) {
      case 'BITMAP': {
        const [x, y, bpr, rows, mode, data] = a;
        const hex = (data ?? '').replace(/^HEX:/, '');
        const total = n(bpr) * n(rows);
        if (n(mode) !== 0) warnings.push(`Line ${li + 1}: BITMAP mode ${mode} (OR/XOR) is shown as a plain overwrite.`);
        if (total > 0) body.push(`^FO${n(x)},${n(y)}^GFA,${total},${total},${n(bpr)},${hex}^FS`);
        break;
      }
      case 'SIZE':
        head = head.filter((h) => !/^\^(PW|LL)/.test(h));
        head.push(`^PW${toDots(a[0])}`);
        if (a[1]) head.push(`^LL${toDots(a[1])}`);
        break;
      case 'REFERENCE':
        head = head.filter((h) => !h.startsWith('^LH'));
        head.push(`^LH${n(a[0])},${n(a[1])}`);
        break;
      case 'CLS':
        body = [];
        break;
      case 'TEXT': {
        const [x, y, font, r, xm, ym, ...rest] = a;
        const data = unquote(rest.pop());
        const align = n(rest[0], 0);
        const f = unquote(font);
        let w: number;
        let h: number;
        let zplFont = '0';
        if (TSPL_FONTS[f]) {
          [w, h] = TSPL_FONTS[f];
          const xScale = Math.max(1, n(xm, 1));
          if (options.monospaceBitmap) {
            zplFont = 'D';
            w = w * xScale;
          } else {
            w = bitmapWidth(w * xScale);
          }
          h *= Math.max(1, n(ym, 1));
        } else {
          // "0" and .TTF fonts are scalable; the multipliers are point sizes
          h = Math.round(n(ym, 10) * (dpi / 72));
          w = Math.round(n(xm, 10) * (dpi / 72));
        }
        // TSPL alignment 2/3 anchors x at the centre/right; approximate with a field block
        if (align === 2 || align === 3) {
          // right: a block from the left edge to x; centre: a block centred on x
          const half = Math.max(1, Math.min(n(x), 800));
          const x0 = align === 2 ? n(x) - half : 0;
          const width = align === 2 ? half * 2 : Math.max(1, n(x));
          body.push(`^FO${x0},${n(y)}^A${zplFont}${rotDeg(r)},${h},${w}^FB${width},1,0,${align === 2 ? 'C' : 'R'}${fd(data)}`);
        } else body.push(`^FO${n(x)},${n(y)}^A${zplFont}${rotDeg(r)},${h},${w}${fd(data)}`);
        break;
      }
      case 'BLOCK': {
        const [x, y, w, h, font, r, xm, ym, ...rest] = a;
        const data = unquote(rest.pop());
        const f = unquote(font);
        const isBitmap = Boolean(TSPL_FONTS[f]);
        const zplFont = isBitmap && options.monospaceBitmap ? 'D' : '0';
        const [fw, fh] = isBitmap
          ? [
              options.monospaceBitmap
                ? TSPL_FONTS[f][0] * Math.max(1, n(xm, 1))
                : bitmapWidth(TSPL_FONTS[f][0] * Math.max(1, n(xm, 1))),
              TSPL_FONTS[f][1] * Math.max(1, n(ym, 1)),
            ]
          : [Math.round(n(xm, 10) * dpi / 72), Math.round(n(ym, 10) * dpi / 72)];
        const lines = Math.max(1, Math.floor(n(h) / Math.max(1, fh)));
        const align = ['L', 'L', 'C', 'R'][n(rest[1], 0)] ?? 'L';
        body.push(`^FO${n(x)},${n(y)}^A${zplFont}${rotDeg(r)},${fh},${fw}^FB${n(w)},${lines},${n(rest[0], 0)},${align}${fd(data.replace(/\\\[L\]|\\n/g, '\\&'))}`);
        break;
      }
      case 'BARCODE': {
        const [x, y, type, h, human, r, narrow, wide, ...rest] = a;
        const o = rotDeg(r);
        const bc = tsplBarcode(unquote(type), o, n(h, 50), n(human));
        if (!bc) {
          warnings.push(`Line ${li + 1}: TSPL barcode "${unquote(type)}" is not drawn.`);
          break;
        }
        const ratio = Math.min(3, Math.max(2, n(wide, 2) / Math.max(1, n(narrow, 1))));
        body.push(`^FO${n(x)},${n(y)}^BY${Math.max(1, n(narrow, 2))},${ratio.toFixed(1)},${n(h, 50)}${bc}${fd(unquote(rest.pop()))}`);
        break;
      }
      case 'QRCODE': {
        const [x, y, ecc, cell, , r, ...rest] = a;
        const data = unquote(rest.pop());
        body.push(`^FO${n(x)},${n(y)}^BQ${rotDeg(r)},2,${Math.min(10, Math.max(1, n(cell, 4)))}^FD${(ecc || 'M').toUpperCase()}A,${data}^FS`);
        break;
      }
      case 'DMATRIX': {
        const [x, y, , , ...rest] = a;
        body.push(`^FO${n(x)},${n(y)}^BXN,6,200^FD${unquote(rest.pop())}^FS`);
        break;
      }
      case 'PDF417': {
        const [x, y, , , r, ...rest] = a;
        body.push(`^FO${n(x)},${n(y)}^B7${rotDeg(r)},8,0,,,N^FD${unquote(rest.pop())}^FS`);
        break;
      }
      case 'BOX': {
        const [x, y, x2, y2, t, rad] = a.map((v) => n(v));
        const w = Math.abs(x2 - x);
        const h = Math.abs(y2 - y);
        const round = rad ? Math.min(8, Math.round((rad / Math.min(w, h)) * 16)) : 0;
        body.push(`^FO${Math.min(x, x2)},${Math.min(y, y2)}^GB${w},${h},${t || 1},B,${round}^FS`);
        break;
      }
      case 'BAR': {
        const [x, y, w, h] = a.map((v) => n(v));
        body.push(`^FO${x},${y}^GB${w},${h},${Math.min(w, h)}^FS`);
        break;
      }
      case 'ERASE': {
        const [x, y, w, h] = a.map((v) => n(v));
        body.push(`^FO${x},${y}^GB${w},${h},${Math.min(w, h)},W^FS`);
        break;
      }
      case 'REVERSE': {
        const [x, y, w, h] = a.map((v) => n(v));
        body.push(`^FO${x},${y}^FR^GB${w},${h},${Math.min(w, h)}^FS`);
        break;
      }
      case 'CIRCLE': {
        const [x, y, d, t] = a.map((v) => n(v));
        body.push(`^FO${x},${y}^GC${d},${t || 1}^FS`);
        break;
      }
      case 'ELLIPSE': {
        const [x, y, w, h, t] = a.map((v) => n(v));
        body.push(`^FO${x},${y}^GE${w},${h},${t || 1}^FS`);
        break;
      }
      case 'DIAGONAL': {
        const [x1, y1, x2, y2, t] = a.map((v) => n(v));
        body.push(`^FO${Math.min(x1, x2)},${Math.min(y1, y2)}^GD${Math.abs(x2 - x1) || t},${Math.abs(y2 - y1) || t},${t || 1},B,${(x2 - x1) * (y2 - y1) < 0 ? 'R' : 'L'}^FS`);
        break;
      }
      case 'PRINT':
        flush(n(a[0], 1) * Math.max(1, n(a[1], 1)));
        break;
      case 'DIRECTION': {
        head = head.filter((h) => !h.startsWith('^PO'));
        if (n(a[0]) === 0) head.push('^POI');
        break;
      }
      case 'GAP':
      case 'BLINE':
      case 'OFFSET':
      case 'SPEED':
      case 'DENSITY':
      case 'SET':
      case 'CODEPAGE':
      case 'SHIFT':
      case 'HOME':
      case 'FEED':
      case 'KILL':
      case 'DOWNLOAD':
      case 'EOP':
      case 'SOUND':
      case 'LIMITFEED':
        break;
      default:
        warnings.push(`Line ${li + 1}: TSPL command "${cmd}" is not drawn.`);
    }
  });
  flush();
  return { zpl: labels.join('\n\n'), warnings };
}

export function toZpl(src: string, lang: LabelLanguage, dpmm = 8, options: ConvertOptions = {}): ConvertResult {
  if (lang === 'epl') return eplToZpl(src, options);
  if (lang === 'tspl') return tsplToZpl(src, dpmm, options);
  return { zpl: src, warnings: [] };
}

// ─── CSV for batch labels ──────────────────────────────────────────────

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  const delim = (text.split('\n')[0].match(/\t/g)?.length ?? 0) > (text.split('\n')[0].match(/,/g)?.length ?? 0) ? '\t' : text.split('\n')[0].includes(';') && !text.split('\n')[0].includes(',') ? ';' : ',';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      cur = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((v) => v !== '')) rows.push(row);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}
