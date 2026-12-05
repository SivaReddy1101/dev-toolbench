/**
 * A small label model shared by the label designer and the language converter.
 *
 *  ZPL ──zplToModel──▶ LabelModel ──modelToZpl / modelToEpl / modelToTspl──▶ ZPL / EPL / TSPL
 *
 * EPL and TSPL are read by first turning them into ZPL (label-convert.ts), so every language can be
 * converted into every other one. Fields the model does not understand are kept as raw ZPL, so a
 * ZPL label opened in the designer and saved again keeps them.
 */
import { applyFieldHex, splitLabels, tokenizeZpl, type ZplToken } from './zpl';
import { BITMAP_ADVANCE, toZpl, type LabelLanguage } from './label-convert';
import { bitmapToBinary, gfToBitmap } from './label-bitmap';

export type Rotation = 0 | 90 | 180 | 270;
export type Symbology = 'code128' | 'code39' | 'code93' | 'ean13' | 'ean8' | 'upca' | 'i2of5';
export type Ecc = 'L' | 'M' | 'Q' | 'H';

interface Base {
  id: string;
  x: number;
  y: number;
}
export interface TextEl extends Base {
  type: 'text';
  text: string;
  /** Character height and width in dots. */
  height: number;
  width: number;
  rotation: Rotation;
  /** ZPL font name; 0 is the scalable font. */
  font: string;
  /** Wrap into a block this many dots wide (0 = no block). */
  blockWidth: number;
  blockLines: number;
  align: 'L' | 'C' | 'R' | 'J';
  reverse: boolean;
}
export interface BarcodeEl extends Base {
  type: 'barcode';
  symbology: Symbology;
  data: string;
  height: number;
  /** Narrow bar width in dots. */
  module: number;
  ratio: number;
  human: boolean;
  rotation: Rotation;
}
export interface QrEl extends Base {
  type: 'qr';
  data: string;
  /** Dots per module, 1–10. */
  mag: number;
  ecc: Ecc;
}
export interface DataMatrixEl extends Base {
  type: 'datamatrix';
  data: string;
  module: number;
  rotation: Rotation;
}
export interface BoxEl extends Base {
  type: 'box';
  w: number;
  h: number;
  thickness: number;
  rounding: number;
  white: boolean;
  reverse: boolean;
}
export interface EllipseEl extends Base {
  type: 'ellipse';
  w: number;
  h: number;
  thickness: number;
}
export interface ImageEl extends Base {
  type: 'image';
  /** The ^GF command with its parameters, e.g. "^GFA,…". */
  gf: string;
  w: number;
  h: number;
}
export interface RawEl extends Base {
  type: 'raw';
  zpl: string;
}

export type LabelElement = TextEl | BarcodeEl | QrEl | DataMatrixEl | BoxEl | EllipseEl | ImageEl | RawEl;

export interface LabelModel {
  widthDots: number;
  heightDots: number;
  /** ZPL commands kept before the fields (^CI28, ^MD…) and after them (^PQ…). */
  header: string[];
  footer: string[];
  elements: LabelElement[];
}

export interface EmitResult {
  code: string;
  warnings: string[];
}

/** One-time hand-over between the label previewer and the designer (read once, then removed). */
export const LABEL_HANDOFF_KEY = 'dev-toolbench:label-handoff';
export const DESIGNER_IMPORT_KEY = 'dev-toolbench:designer-import';

const taken = new Map<string, string>();
/**
 * Read a hand-over and remove it from storage. React (in development) runs a component's first render twice, so the
 * value is kept for a moment and a second read straight after gets the same answer instead of nothing.
 */
export function takeHandoff(key: string): string | null {
  if (taken.has(key)) return taken.get(key)!;
  const value = localStorage.getItem(key);
  if (value === null) return null;
  localStorage.removeItem(key);
  taken.set(key, value);
  setTimeout(() => taken.delete(key), 0);
  return value;
}

let seq = 0;
export const newId = () => `e${Date.now().toString(36)}${(seq++).toString(36)}`;

const num = (s: string | undefined, d: number) => {
  const v = Number(String(s ?? '').trim());
  return String(s ?? '').trim() !== '' && Number.isFinite(v) ? v : d;
};
const ROT_FROM_LETTER: Record<string, Rotation> = { N: 0, R: 90, I: 180, B: 270 };
const LETTER: Record<Rotation, string> = { 0: 'N', 90: 'R', 180: 'I', 270: 'B' };
const rotOf = (s: string | undefined, d: Rotation): Rotation => ROT_FROM_LETTER[(s ?? '').trim().toUpperCase()] ?? d;

const BARCODE_CODES: Record<string, Symbology> = { '^BC': 'code128', '^B3': 'code39', '^BA': 'code93', '^BE': 'ean13', '^B8': 'ean8', '^BU': 'upca', '^B2': 'i2of5' };
const KNOWN_FIELD = new Set(['^FO', '^FT', '^A', '^FB', '^FR', '^FH', '^FD', '^FV', '^FS', '^GB', '^GC', '^GE', '^GF', '^BQ', '^BX', '^FX', ...Object.keys(BARCODE_CODES)]);
/** Label-wide state commands the parser follows itself. */
const STATE = new Set(['^XA', '^XZ', '^PW', '^LL', '^LH', '^CF', '^BY', '^FW', '^FX']);

// ── ZPL → model ────────────────────────────────────────────────────────

/** Read the first label (^XA…^XZ) of a ZPL document. */
export function zplToModel(zpl: string, fallbackWidth = 812, fallbackHeight = 1218): LabelModel {
  const block = splitLabels(zpl)[0]?.zpl ?? '';
  const model: LabelModel = { widthDots: fallbackWidth, heightDots: fallbackHeight, header: [], footer: [], elements: [] };
  const tokens = tokenizeZpl(block);
  let homeX = 0;
  let homeY = 0;
  let cf = { font: '0', h: 30, w: 30 };
  let by = { module: 2, ratio: 3, height: 10 };
  let fw: Rotation = 0;
  let field: ZplToken[] = [];

  const finish = (end: ZplToken | undefined) => {
    if (!field.length) return;
    const tokensOf = field;
    field = [];
    const src = block.slice(tokensOf[0].start, end ? end.end : tokensOf[tokensOf.length - 1].end).trim();
    const get = (code: string) => tokensOf.find((t) => t.code === code);
    const unknown = tokensOf.some((t) => !KNOWN_FIELD.has(t.code) && !STATE.has(t.code));
    const origin = get('^FO') ?? get('^FT');
    const p = (origin?.params ?? '').split(',');
    const typeset = origin?.code === '^FT';
    const x = num(p[0], 0) + homeX;
    let y = num(p[1], 0) + homeY;
    if (unknown || !origin) {
      if (src.replace(/\^FS$/, '').trim()) model.elements.push({ id: newId(), type: 'raw', x, y, zpl: src });
      return;
    }
    const fh = get('^FH');
    const dataTok = get('^FD') ?? get('^FV');
    const indicator = fh ? fh.params.trim()[0] || '_' : '';
    const data = dataTok ? (fh ? applyFieldHex(dataTok.params, indicator) : dataTok.params) : '';
    const reverse = !!get('^FR');
    const barTok = tokensOf.find((t) => BARCODE_CODES[t.code]);
    if (barTok) {
      const a = barTok.params.split(',');
      const sym = BARCODE_CODES[barTok.code];
      // parameter positions differ: ^B3 has a check-digit flag before the height
      const hIdx = sym === 'code39' ? 2 : 1;
      const humanIdx = hIdx + 1;
      const height = num(a[hIdx], by.height);
      if (typeset) y -= height;
      model.elements.push({ id: newId(), type: 'barcode', x, y, symbology: sym, data, height, module: by.module, ratio: by.ratio, human: (a[humanIdx] ?? 'Y').trim().toUpperCase() !== 'N', rotation: rotOf(a[0], fw) });
      return;
    }
    const qr = get('^BQ');
    if (qr) {
      const a = qr.params.split(',');
      const m = data.match(/^([HQML])([AM]?),(.*)$/s);
      model.elements.push({ id: newId(), type: 'qr', x, y, mag: Math.min(10, Math.max(1, num(a[2], 3))), ecc: (m?.[1] as Ecc) ?? 'Q', data: m ? m[3] : data });
      return;
    }
    const dm = get('^BX');
    if (dm) {
      const a = dm.params.split(',');
      model.elements.push({ id: newId(), type: 'datamatrix', x, y, data, module: num(a[1], 6), rotation: rotOf(a[0], fw) });
      return;
    }
    const gb = get('^GB');
    if (gb) {
      const a = gb.params.split(',');
      const t = num(a[2], 1);
      model.elements.push({ id: newId(), type: 'box', x, y, w: num(a[0], t), h: num(a[1], t), thickness: t, white: (a[3] ?? '').trim().toUpperCase() === 'W', rounding: num(a[4], 0), reverse });
      return;
    }
    const gc = get('^GC');
    if (gc) {
      const a = gc.params.split(',');
      const d = num(a[0], 3);
      model.elements.push({ id: newId(), type: 'ellipse', x, y, w: d, h: d, thickness: num(a[1], 1) });
      return;
    }
    const ge = get('^GE');
    if (ge) {
      const a = ge.params.split(',');
      model.elements.push({ id: newId(), type: 'ellipse', x, y, w: num(a[0], 3), h: num(a[1], 3), thickness: num(a[2], 1) });
      return;
    }
    const gf = get('^GF');
    if (gf) {
      const a = gf.params.split(',');
      const bytesPerRow = num(a[3], 1);
      const total = num(a[2], 0);
      model.elements.push({ id: newId(), type: 'image', x, y, gf: `^GF${gf.params}`, w: bytesPerRow * 8, h: Math.max(1, Math.round(total / Math.max(1, bytesPerRow))) });
      return;
    }
    if (dataTok) {
      const font = get('^A');
      let fontName = cf.font;
      let rotation = fw;
      let h = cf.h;
      let w = cf.w;
      if (font) {
        const name = font.params[0] ?? '0';
        const a = font.params.slice(1).split(',');
        fontName = name;
        rotation = rotOf(a[0], fw);
        h = num(a[1], cf.h);
        w = num(a[2], 0) || h;
      }
      const fb = get('^FB');
      const b = fb ? fb.params.split(',') : [];
      if (typeset) y -= h;
      model.elements.push({
        id: newId(),
        type: 'text',
        x,
        y,
        text: data.replace(/\\&/g, '\n'),
        height: h,
        width: w,
        rotation,
        font: fontName,
        blockWidth: fb ? num(b[0], 0) : 0,
        blockLines: fb ? num(b[1], 1) : 1,
        align: ((b[3] ?? 'L').trim().toUpperCase() as TextEl['align']) || 'L',
        reverse,
      });
      return;
    }
    model.elements.push({ id: newId(), type: 'raw', x, y, zpl: src });
  };

  for (const t of tokens) {
    const a = t.params.split(',');
    switch (t.code) {
      case '^XA':
      case '^XZ':
      case '^FX':
        continue;
      case '^PW':
        model.widthDots = num(a[0], model.widthDots);
        continue;
      case '^LL':
        model.heightDots = num(a[0], model.heightDots);
        continue;
      case '^LH':
        homeX = num(a[0], 0);
        homeY = num(a[1], 0);
        continue;
      case '^CF':
        cf = { font: (a[0] ?? '0').trim() || '0', h: num(a[1], cf.h), w: num(a[2], 0) || num(a[1], cf.h) };
        continue;
      case '^BY':
        by = { module: num(a[0], by.module), ratio: num(a[1], by.ratio), height: num(a[2], by.height) };
        continue;
      case '^FW':
        fw = rotOf(a[0], 0);
        continue;
      case '^FO':
      case '^FT':
        if (field.length) finish(undefined);
        field = [t];
        continue;
      case '^FS':
        if (field.length) finish(t);
        continue;
      default:
        if (field.length) field.push(t);
        else (model.elements.length ? model.footer : model.header).push(block.slice(t.start, t.end).trim());
    }
  }
  if (field.length) finish(undefined);
  return model;
}

// ── model → ZPL ────────────────────────────────────────────────────────

/** ^FD that survives ^ and ~ in the data (via ^FH), but leaves {variables} untouched. */
function zplFd(text: string): string {
  if (!/[\^~]/.test(text)) return `^FD${text}^FS`;
  const parts = text.split(/(\{[a-zA-Z0-9_]+\})/);
  const enc = parts.map((p, i) => (i % 2 ? p : p.replace(/[\^~_]/g, (c) => `_${c.charCodeAt(0).toString(16).toUpperCase()}`))).join('');
  return `^FH_^FD${enc}^FS`;
}

const ZPL_BARCODE: Record<Symbology, (o: string, h: number, f: string) => string> = {
  code128: (o, h, f) => `^BC${o},${h},${f},N,N`,
  code39: (o, h, f) => `^B3${o},N,${h},${f},N`,
  code93: (o, h, f) => `^BA${o},${h},${f},N,N`,
  ean13: (o, h, f) => `^BE${o},${h},${f},N`,
  ean8: (o, h, f) => `^B8${o},${h},${f},N`,
  upca: (o, h, f) => `^BU${o},${h},${f},N,Y`,
  i2of5: (o, h, f) => `^B2${o},${h},${f},N,N`,
};

export function elementToZpl(el: LabelElement): string {
  const fo = `^FO${Math.round(el.x)},${Math.round(el.y)}`;
  switch (el.type) {
    case 'text': {
      const block = el.blockWidth > 0 ? `^FB${el.blockWidth},${Math.max(1, el.blockLines)},0,${el.align},0` : '';
      return `${fo}^A${el.font || '0'}${LETTER[el.rotation]},${el.height},${el.width}${block}${el.reverse ? '^FR' : ''}${zplFd(el.text.replace(/\n/g, '\\&'))}`;
    }
    case 'barcode':
      return `${fo}^BY${el.module},${el.ratio},${el.height}${ZPL_BARCODE[el.symbology](LETTER[el.rotation], el.height, el.human ? 'Y' : 'N')}${zplFd(el.data)}`;
    case 'qr':
      return `${fo}^BQN,2,${el.mag}^FD${el.ecc}A,${el.data}^FS`;
    case 'datamatrix':
      return `${fo}^BX${LETTER[el.rotation]},${el.module},200${zplFd(el.data)}`;
    case 'box':
      return `${fo}${el.reverse ? '^FR' : ''}^GB${el.w},${el.h},${el.thickness},${el.white ? 'W' : 'B'},${el.rounding}^FS`;
    case 'ellipse':
      return el.w === el.h ? `${fo}^GC${el.w},${el.thickness},B^FS` : `${fo}^GE${el.w},${el.h},${el.thickness},B^FS`;
    case 'image':
      return `${fo}${el.gf}^FS`;
    case 'raw':
      return el.zpl;
  }
}

export function modelToZpl(m: LabelModel): string {
  return ['^XA', ...m.header, `^PW${m.widthDots}`, `^LL${m.heightDots}`, ...m.elements.map(elementToZpl), ...m.footer, '^XZ'].join('\n');
}

// ── model → EPL2 ───────────────────────────────────────────────────────

const eplQuote = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const EPL_FONT_SIZES: [string, number, number][] = [['1', 8, 12], ['2', 10, 16], ['3', 12, 20], ['4', 14, 24], ['5', 32, 48]];
const EPL_ROT: Record<Rotation, number> = { 0: 0, 90: 1, 180: 2, 270: 3 };
const EPL_BARCODE: Partial<Record<Symbology, string>> = { code128: '1', code39: '3', code93: '9', ean13: 'E30', ean8: 'E80', upca: 'UA0', i2of5: '2' };

/** The EPL font and multipliers whose size comes closest to a height/width in dots. */
export function pickEplFont(h: number, w: number): { font: string; hm: number; vm: number } {
  let best = { font: '3', fw: 12, vm: 1, err: Infinity };
  for (const [font, fw, fh] of EPL_FONT_SIZES) {
    for (let vm = 1; vm <= 9; vm++) {
      const err = Math.abs(fh * vm - h);
      // on a tie, prefer the font that needs the smaller multiplier (sharper text)
      if (err < best.err || (err === best.err && vm < best.vm)) best = { font, fw, vm, err };
    }
  }
  // the EPL reader draws font f at width fw × hm, so this is its exact inverse
  const hm = Math.min(6, Math.max(1, Math.round(((w || h) * BITMAP_ADVANCE) / best.fw)));
  return { font: best.font, hm, vm: best.vm };
}

const imageBitmap = (el: ImageEl) => {
  try {
    return gfToBitmap(el.gf);
  } catch {
    return null;
  }
};

/** EPL and TSPL images are binary: the code then holds bytes 0–255 as characters and must be saved byte for byte. */
export const hasBinaryImage = (m: LabelModel, lang: LabelLanguage) => lang !== 'zpl' && m.elements.some((e) => e.type === 'image');

export function modelToEpl(m: LabelModel): EmitResult {
  const warnings: string[] = [];
  const lines = ['N', `q${m.widthDots}`, `Q${m.heightDots},24`];
  for (const el of m.elements) {
    const x = Math.round(el.x);
    const y = Math.round(el.y);
    switch (el.type) {
      case 'text': {
        const f = pickEplFont(el.height, el.width);
        const rows = el.text.split('\n');
        if (el.blockWidth > 0 && el.text.length * el.width * 0.6 > el.blockWidth) warnings.push(`EPL has no text wrapping: "${el.text.slice(0, 20)}" is written as one line.`);
        rows.forEach((row, i) => lines.push(`A${x},${y + i * el.height},${EPL_ROT[el.rotation]},${f.font},${f.hm},${f.vm},${el.reverse ? 'R' : 'N'},${eplQuote(row)}`));
        break;
      }
      case 'barcode': {
        const t = EPL_BARCODE[el.symbology];
        if (!t) {
          warnings.push(`EPL has no ${el.symbology} barcode; it was left out.`);
          break;
        }
        const wide = Math.round(el.module * el.ratio);
        lines.push(`B${x},${y},${EPL_ROT[el.rotation]},${t},${el.module},${wide},${el.height},${el.human ? 'B' : 'N'},${eplQuote(el.data)}`);
        break;
      }
      case 'qr':
        lines.push(`b${x},${y},Q,m2,s${el.mag},e${el.ecc},${eplQuote(el.data)}`);
        break;
      case 'datamatrix':
        lines.push(`b${x},${y},D,${eplQuote(el.data)}`);
        break;
      case 'box': {
        const filled = el.thickness >= Math.min(el.w, el.h);
        if (el.reverse) lines.push(`LE${x},${y},${el.w},${el.h}`);
        else if (el.white) lines.push(`LW${x},${y},${el.w},${el.h}`);
        else if (filled) lines.push(`LO${x},${y},${el.w},${el.h}`);
        else lines.push(`X${x},${y},${el.thickness},${x + el.w},${y + el.h}`);
        if (el.rounding) warnings.push('EPL boxes have square corners; rounding was dropped.');
        break;
      }
      case 'ellipse':
        warnings.push('EPL cannot draw circles or ellipses; one was left out.');
        break;
      case 'image': {
        // GW sends the picture as raw bytes right after the command (0 = black)
        const b = imageBitmap(el);
        if (b) lines.push(`GW${x},${y},${b.bytesPerRow},${b.rows},${bitmapToBinary(b)}`);
        else warnings.push('An image could not be converted for EPL and was left out.');
        break;
      }
      case 'raw':
        warnings.push(`ZPL kept as-is has no EPL equivalent and was left out: ${el.zpl.slice(0, 40)}`);
        break;
    }
  }
  lines.push('P1');
  return { code: lines.join('\n'), warnings: [...new Set(warnings)] };
}

// ── model → TSPL ───────────────────────────────────────────────────────

const tsplQuote = (s: string) => `"${s.replace(/"/g, '\\["]')}"`;
const TSPL_BARCODE: Record<Symbology, string> = { code128: '128', code39: '39', code93: '93', ean13: 'EAN13', ean8: 'EAN8', upca: 'UPCA', i2of5: '25' };
const round1 = (v: number) => Math.round(v * 10) / 10;

export function modelToTspl(m: LabelModel, dpmm = 8): EmitResult {
  const warnings: string[] = [];
  const dpi = dpmm * 25.4;
  const pt = (dots: number) => Math.max(1, Math.round((dots * 72) / dpi));
  // label sizes in whole or quarter inches are written in inches (SIZE 4,6), others in mm
  const printerDpi = ({ 6: 152, 8: 203, 12: 300, 24: 600 } as Record<number, number>)[dpmm] ?? dpi;
  const quarter = (dots: number) => Math.abs(((dots / printerDpi) * 4) - Math.round((dots / printerDpi) * 4)) < 0.03;
  const size =
    quarter(m.widthDots) && quarter(m.heightDots)
      ? `SIZE ${Math.round((m.widthDots / printerDpi) * 4) / 4},${Math.round((m.heightDots / printerDpi) * 4) / 4}`
      : `SIZE ${round1(m.widthDots / dpmm)} mm,${round1(m.heightDots / dpmm)} mm`;
  const lines = [size, quarter(m.widthDots) && quarter(m.heightDots) ? 'GAP 0.12,0' : 'GAP 3 mm,0 mm', 'DIRECTION 1', 'CLS'];
  for (const el of m.elements) {
    const x = Math.round(el.x);
    const y = Math.round(el.y);
    switch (el.type) {
      case 'text': {
        if (el.blockWidth > 0) {
          const align = { L: 1, C: 2, R: 3, J: 1 }[el.align];
          lines.push(`BLOCK ${x},${y},${el.blockWidth},${el.height * Math.max(1, el.blockLines)},"0",${el.rotation},${pt(el.width)},${pt(el.height)},0,${align},${tsplQuote(el.text.replace(/\n/g, '\\[L]'))}`);
        } else {
          el.text.split('\n').forEach((row, i) => lines.push(`TEXT ${x},${y + i * el.height},"0",${el.rotation},${pt(el.width)},${pt(el.height)},${tsplQuote(row)}`));
        }
        if (el.reverse) {
          // TSPL can only invert an area after drawing. On a black bar, invert it first so the text lands on
          // white, then invert back (white text on black). On white, invert once: a black block with white text.
          const w = Math.round(el.blockWidth || el.text.length * el.width * BITMAP_ADVANCE);
          const h = el.height * (el.blockWidth ? Math.max(1, el.blockLines) : el.text.split('\n').length);
          const onBlack = m.elements.some(
            (b) => b.type === 'box' && b !== (el as unknown) && !b.white && !b.reverse && b.thickness >= Math.min(b.w, b.h) && b.x <= x && b.y <= y && b.x + b.w >= x + w && b.y + b.h >= y + h,
          );
          const rev = `REVERSE ${x},${y},${w},${h}`;
          if (onBlack) lines.splice(lines.length - (el.blockWidth > 0 ? 1 : el.text.split('\n').length), 0, rev);
          lines.push(rev);
        }
        break;
      }
      case 'barcode': {
        const wide = Math.round(el.module * el.ratio);
        lines.push(`BARCODE ${x},${y},"${TSPL_BARCODE[el.symbology]}",${el.height},${el.human ? 1 : 0},${el.rotation},${el.module},${wide},${tsplQuote(el.data)}`);
        break;
      }
      case 'qr':
        lines.push(`QRCODE ${x},${y},${el.ecc},${el.mag},A,0,${tsplQuote(el.data)}`);
        break;
      case 'datamatrix':
        lines.push(`DMATRIX ${x},${y},${el.module * 24},${el.module * 24},${tsplQuote(el.data)}`);
        break;
      case 'box': {
        const filled = el.thickness >= Math.min(el.w, el.h);
        if (el.reverse) lines.push(`REVERSE ${x},${y},${el.w},${el.h}`);
        else if (el.white) {
          lines.push(`ERASE ${x},${y},${el.w},${el.h}`);
        } else if (filled) lines.push(`BAR ${x},${y},${el.w},${el.h}`);
        else lines.push(`BOX ${x},${y},${x + el.w},${y + el.h},${el.thickness}${el.rounding ? `,${Math.round((el.rounding / 16) * Math.min(el.w, el.h))}` : ''}`);
        break;
      }
      case 'ellipse':
        lines.push(el.w === el.h ? `CIRCLE ${x},${y},${el.w},${el.thickness}` : `ELLIPSE ${x},${y},${el.w},${el.h},${el.thickness}`);
        break;
      case 'image': {
        const b = imageBitmap(el);
        if (b) lines.push(`BITMAP ${x},${y},${b.bytesPerRow},${b.rows},0,${bitmapToBinary(b)}`);
        else warnings.push('An image could not be converted for TSPL and was left out.');
        break;
      }
      case 'raw':
        warnings.push(`ZPL kept as-is has no TSPL equivalent and was left out: ${el.zpl.slice(0, 40)}`);
        break;
    }
  }
  lines.push('PRINT 1');
  return { code: lines.join('\n'), warnings: [...new Set(warnings)] };
}

export function modelTo(m: LabelModel, lang: LabelLanguage, dpmm = 8): EmitResult {
  if (lang === 'zpl') return { code: modelToZpl(m), warnings: [] };
  if (lang === 'epl') return modelToEpl(m);
  return modelToTspl(m, dpmm);
}

// ── language → language ────────────────────────────────────────────────

/** Convert label code between ZPL, EPL and TSPL. Every label in the source is converted. */
export function convertLabel(src: string, from: LabelLanguage, to: LabelLanguage, dpmm = 8, widthDots = 812, heightDots = 1218): EmitResult {
  if (from === to) return { code: src, warnings: [] };
  const asZpl = toZpl(src, from, dpmm);
  if (to === 'zpl') return { code: asZpl.zpl, warnings: asZpl.warnings };
  const warnings = [...asZpl.warnings];
  const out = splitLabels(asZpl.zpl).map((b) => {
    const r = modelTo(zplToModel(b.zpl, widthDots, heightDots), to, dpmm);
    warnings.push(...r.warnings);
    return r.code;
  });
  return { code: out.join('\n\n'), warnings: [...new Set(warnings)] };
}
