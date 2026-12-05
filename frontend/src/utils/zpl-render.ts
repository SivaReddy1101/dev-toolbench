/**
 * Offline ZPL renderer: draws one ^XA…^XZ label onto a canvas, in printer dots.
 * Covers the commands used on everyday labels: text (^A/^CF/^FB/^FH/^FR/^FW), boxes and
 * shapes (^GB/^GC/^GE/^GD), images (^GF), and barcodes (^BC ^B3 ^BA ^BE ^B8 ^BU ^B2 ^BQ ^BX ^B7).
 */
import bwipjs from 'bwip-js/browser';
import { applyFieldHex, decodeGraphicField, gs1CheckDigit, splitParams, tokenizeZpl } from './zpl';

type Orientation = 'N' | 'R' | 'I' | 'B';

export interface RenderResult {
  warnings: string[];
}

function orient(value: string | undefined, fallback: Orientation): Orientation {
  const v = (value ?? '').trim().toUpperCase();
  return v === 'N' || v === 'R' || v === 'I' || v === 'B' ? v : fallback;
}

function num(value: string | undefined, fallback: number): number {
  const n = Number((value ?? '').trim());
  return value !== undefined && value.trim() !== '' && Number.isFinite(n) ? n : fallback;
}

/** Run `draw` with the context set so (0,0) is the top-left of a w×h box placed at x,y and rotated. */
function withOrientation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  o: Orientation,
  draw: () => void,
) {
  ctx.save();
  switch (o) {
    case 'R':
      ctx.translate(x + h, y);
      ctx.rotate(Math.PI / 2);
      break;
    case 'I':
      ctx.translate(x + w, y + h);
      ctx.rotate(Math.PI);
      break;
    case 'B':
      ctx.translate(x, y + w);
      ctx.rotate(-Math.PI / 2);
      break;
    default:
      ctx.translate(x, y);
  }
  draw();
  ctx.restore();
}

/** Width/height of a w×h box after rotation. */
function rotatedSize(w: number, h: number, o: Orientation) {
  return o === 'R' || o === 'B' ? { w: h, h: w } : { w, h };
}

const BARCODE_CODES = new Set(['^BC', '^B3', '^BA', '^BE', '^B8', '^BU', '^B2', '^BQ', '^BX', '^B7']);

interface PendingBarcode {
  code: string;
  params: string[];
}

function fontCss(name: string, px: number): string {
  return name === '0'
    ? `bold ${px}px "Arial Narrow", "Roboto Condensed", Arial, sans-serif`
    : `${px}px "Cascadia Mono", Consolas, "Courier New", monospace`;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(/(\s+)/).filter((w) => w !== '');
    let line = '';
    for (const word of words) {
      const candidate = line + word;
      if (line && maxWidth > 0 && ctx.measureText(candidate.trimEnd()).width > maxWidth) {
        out.push(line.trimEnd());
        line = word.trimStart();
      } else {
        line = candidate;
      }
    }
    out.push(line.trimEnd());
  }
  return out.slice(0, Math.max(1, maxLines));
}

export function renderZplLabel(
  canvas: HTMLCanvasElement,
  zpl: string,
  widthDots: number,
  heightDots: number,
): RenderResult {
  const warnings: string[] = [];
  canvas.width = Math.max(1, Math.round(widthDots));
  canvas.height = Math.max(1, Math.round(heightDots));
  const ctx = canvas.getContext('2d');
  if (!ctx) return { warnings };
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Label-level state
  let homeX = 0;
  let homeY = 0;
  let defaultOrient: Orientation = 'N';
  let cfFont = '0';
  let cfH = 30;
  let cfW = 30;
  let byW = 2;
  let byRatio = 3;
  let byH = 10;
  let printWidth = canvas.width;
  let invertLabel = false;
  let reverseAll = false;

  // Field-level state
  let x = 0;
  let y = 0;
  let typeset = false;
  let fontName: string | null = null;
  let fontOrient: Orientation | null = null;
  let fontH = 0;
  let fontW = 0;
  let block: { width: number; maxLines: number; spacing: number; align: string } | null = null;
  let reverse = false;
  let hexIndicator: string | null = null;
  let barcode: PendingBarcode | null = null;

  const resetField = () => {
    typeset = false;
    fontName = null;
    fontOrient = null;
    fontH = 0;
    fontW = 0;
    block = null;
    reverse = false;
    hexIndicator = null;
    barcode = null;
  };

  const ink = () => (reverse || reverseAll ? '#ffffff' : '#000000');
  const beginInk = () => {
    if (reverse || reverseAll) ctx.globalCompositeOperation = 'difference';
  };

  const drawText = (raw: string) => {
    const name = fontName ?? cfFont;
    const h = Math.max(4, fontH || cfH);
    const w = Math.max(1, fontW || (fontName ? h : cfW) || h);
    const o = fontOrient ?? defaultOrient;
    const text = raw.replace(/\\&/g, '\n');
    ctx.save();
    ctx.font = fontCss(name, h);
    // Font 0 is a condensed face; bitmap fonts are monospaced cells w dots wide.
    const scaleX =
      name === '0' ? Math.max(0.3, Math.min(3, (w / h) * 0.92)) : Math.max(0.3, Math.min(3, w / (ctx.measureText('M').width || h * 0.6)));
    const measure = (s: string) => ctx.measureText(s).width * scaleX;
    let lines: string[];
    let blockW: number;
    if (block && block.width > 0) {
      ctx.save();
      ctx.scale(scaleX, 1);
      lines = wrapLines(ctx, text, block.width / scaleX, block.maxLines);
      ctx.restore();
      blockW = block.width;
    } else {
      lines = [text.replace(/\n/g, ' ')];
      blockW = measure(lines[0]);
    }
    const lineStep = h + (block?.spacing ?? 0);
    const blockH = lineStep * (lines.length - 1) + h;
    const size = rotatedSize(blockW, blockH, o);
    // ^FT gives the baseline of the (last) line for normal text; convert to a top-left corner.
    let ox = x;
    let oy = y;
    if (typeset) {
      if (o === 'N') oy = y - blockH + h * 0.2;
      else if (o === 'I') oy = y - h * 0.2;
      else if (o === 'R') ox = x - size.w + h * 0.2;
      else ox = x - h * 0.2;
    }
    withOrientation(ctx, ox, oy, blockW, blockH, o, () => {
      beginInk();
      ctx.fillStyle = ink();
      ctx.textBaseline = 'top';
      lines.forEach((line, i) => {
        const lw = measure(line);
        let dx = 0;
        if (block?.align === 'C') dx = (blockW - lw) / 2;
        else if (block?.align === 'R') dx = blockW - lw;
        ctx.save();
        ctx.translate(dx, i * lineStep + h * 0.08);
        ctx.scale(scaleX, 1);
        ctx.fillText(line, 0, 0);
        ctx.restore();
      });
    });
    ctx.restore();
  };

  const drawBarcode = (pending: PendingBarcode, raw: string) => {
    const p = pending.params;
    const o = orient(p[0], defaultOrient);
    const off = document.createElement('canvas');
    let halve = false; // bwip-js draws QR and Data Matrix at 2 px per module per scale step
    let showText = false;
    let textAbove = false;
    let barH = byH;
    const color = ink() === '#ffffff' ? 'FFFFFF' : '000000';
    const common = { barcolor: color } as Record<string, unknown>;
    let text = raw;
    try {
      switch (pending.code) {
        case '^BC': {
          barH = num(p[1], byH);
          showText = (p[2] ?? 'Y').toUpperCase() !== 'N';
          textAbove = (p[3] ?? 'N').toUpperCase() === 'Y';
          // strip Code 128 subset switches such as >; >: >5 used in mode N
          text = raw.replace(/>([0-9:;<=>])/g, (_m, c: string) => (c === '>' ? '>' : ''));
          bwipjs.toCanvas(off, { bcid: 'code128', text, scaleX: byW, scaleY: 1, height: barH / 2.835, ...common } as never);
          break;
        }
        case '^B3':
          barH = num(p[2], byH);
          showText = (p[3] ?? 'Y').toUpperCase() !== 'N';
          textAbove = (p[4] ?? 'N').toUpperCase() === 'Y';
          bwipjs.toCanvas(off, { bcid: 'code39', text, scaleX: byW, scaleY: 1, height: barH / 2.835, includecheck: (p[1] ?? 'N').toUpperCase() === 'Y', ...common } as never);
          text = `*${raw}*`;
          break;
        case '^BA':
          barH = num(p[1], byH);
          showText = (p[2] ?? 'Y').toUpperCase() !== 'N';
          textAbove = (p[3] ?? 'N').toUpperCase() === 'Y';
          bwipjs.toCanvas(off, { bcid: 'code93', text, scaleX: byW, scaleY: 1, height: barH / 2.835, ...common } as never);
          break;
        case '^BE':
        case '^B8':
        case '^BU': {
          barH = num(p[1], byH);
          showText = (p[2] ?? 'Y').toUpperCase() !== 'N';
          textAbove = (p[3] ?? 'N').toUpperCase() === 'Y';
          const bcid = pending.code === '^BE' ? 'ean13' : pending.code === '^B8' ? 'ean8' : 'upca';
          const len = pending.code === '^BE' ? 12 : pending.code === '^B8' ? 7 : 11;
          text = raw.replace(/\D/g, '').slice(0, len).padStart(len, '0');
          bwipjs.toCanvas(off, { bcid, text, scaleX: byW, scaleY: 1, height: barH / 2.835, ...common } as never);
          text += gs1CheckDigit(text); // printers show the check digit under the bars
          break;
        }
        case '^B2':
          barH = num(p[1], byH);
          showText = (p[2] ?? 'Y').toUpperCase() !== 'N';
          textAbove = (p[3] ?? 'N').toUpperCase() === 'Y';
          text = raw.replace(/\D/g, '');
          if (text.length % 2) text = `0${text}`;
          bwipjs.toCanvas(off, { bcid: 'interleaved2of5', text, scaleX: byW, scaleY: 1, height: barH / 2.835, ...common } as never);
          break;
        case '^BQ': {
          const mag = Math.max(1, Math.min(10, num(p[2], 3)));
          const prefix = raw.match(/^([HQML])([AM])[^,]*,/i);
          text = prefix ? raw.slice(prefix[0].length) : raw;
          bwipjs.toCanvas(off, { bcid: 'qrcode', text, scale: mag, eclevel: prefix ? prefix[1].toUpperCase() : 'Q', ...common } as never);
          halve = true;
          break;
        }
        case '^BX': {
          const module = Math.max(1, num(p[1], byW * 2));
          bwipjs.toCanvas(off, { bcid: 'datamatrix', text, scale: module, ...common } as never);
          halve = true;
          break;
        }
        case '^B7': {
          const rowH = Math.max(1, num(p[1], Math.max(byW * 3, 6)));
          const opts: Record<string, unknown> = { bcid: 'pdf417', text, scaleX: byW, scaleY: 1, rowmult: rowH, ...common };
          if (p[2] && /^\d$/.test(p[2])) opts.eclevel = Number(p[2]);
          if (p[3] && Number(p[3]) > 0) opts.columns = Number(p[3]);
          bwipjs.toCanvas(off, opts as never);
          break;
        }
        default:
          return;
      }
    } catch (err) {
      warnings.push(`${pending.code} barcode could not encode "${raw}": ${err instanceof Error ? err.message.replace(/^bwipp\.\w+#\d+:\s*/, '') : 'invalid data'}`);
      return;
    }

    const bw = halve ? Math.round(off.width / 2) : off.width;
    const bh = halve ? Math.round(off.height / 2) : off.height;
    // Compose bars + interpretation line in an unrotated canvas, then place it with rotation.
    const textPx = Math.max(10, Math.round(byW * 7 + 6));
    const textBand = showText ? textPx + 4 : 0;
    const comp = document.createElement('canvas');
    comp.width = Math.max(1, bw);
    comp.height = Math.max(1, bh + textBand);
    const cctx = comp.getContext('2d');
    if (!cctx) return;
    cctx.imageSmoothingEnabled = false;
    cctx.drawImage(off, 0, textAbove ? textBand : 0, bw, bh);
    if (showText) {
      cctx.fillStyle = color === 'FFFFFF' ? '#ffffff' : '#000000';
      cctx.font = `${textPx}px "Cascadia Mono", Consolas, "Courier New", monospace`;
      cctx.textAlign = 'center';
      cctx.textBaseline = 'top';
      cctx.fillText(text, bw / 2, textAbove ? 0 : bh + 3, bw);
    }
    const size = rotatedSize(comp.width, comp.height, o);
    let ox = x;
    let oy = y;
    if (pending.code === '^BQ') oy += 10; // Zebra places QR codes 10 dots below the field origin
    if (typeset) {
      if (o === 'N') oy = y - bh;
      else if (o === 'I') oy = y;
      else if (o === 'R') ox = x - size.w;
    }
    withOrientation(ctx, ox, oy, comp.width, comp.height, o, () => {
      beginInk();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(comp, 0, 0);
    });
  };

  const tokens = tokenizeZpl(zpl);
  for (const t of tokens) {
    const p = splitParams(t.params);
    switch (t.code) {
      case '^XA':
      case '^XZ':
      case '^FX':
      case '^LL':
        break;
      case '^PW':
        printWidth = Math.max(1, num(p[0], printWidth));
        break;
      case '^LH':
        homeX = num(p[0], 0);
        homeY = num(p[1], 0);
        break;
      case '^FW':
        defaultOrient = orient(p[0], 'N');
        break;
      case '^PO':
        invertLabel = (p[0] ?? '').toUpperCase() === 'I';
        break;
      case '^LR':
        reverseAll = (p[0] ?? '').toUpperCase() === 'Y';
        break;
      case '^CF': {
        if (p[0]) cfFont = p[0].toUpperCase();
        const h = num(p[1], 0);
        const w = num(p[2], 0);
        if (h > 0) {
          cfH = h;
          cfW = w > 0 ? w : h;
        } else if (w > 0) cfW = w;
        break;
      }
      case '^BY':
        byW = Math.max(1, Math.min(10, Math.round(num(p[0], byW))));
        byRatio = num(p[1], byRatio);
        byH = Math.max(1, num(p[2], byH));
        break;
      case '^FO':
      case '^FT':
        x = num(p[0], 0) + homeX;
        y = num(p[1], 0) + homeY;
        typeset = t.code === '^FT';
        break;
      case '^A': {
        const name = (t.params[0] ?? '0').toUpperCase();
        const rest = splitParams(t.params.slice(1));
        fontName = name === '@' ? '0' : name;
        fontOrient = orient(rest[0], defaultOrient);
        fontH = num(rest[1], cfH);
        fontW = num(rest[2], fontH);
        break;
      }
      case '^FB':
        block = {
          width: num(p[0], 0),
          maxLines: Math.max(1, num(p[1], 1)),
          spacing: num(p[2], 0),
          align: (p[3] || 'L').toUpperCase(),
        };
        break;
      case '^FR':
        reverse = true;
        break;
      case '^FH':
        hexIndicator = t.params.trim()[0] ?? '_';
        break;
      case '^GB': {
        const t2 = Math.max(1, num(p[2], 1));
        const w = Math.max(t2, num(p[0], t2));
        const h = Math.max(t2, num(p[1], t2));
        const white = (p[3] ?? 'B').toUpperCase() === 'W';
        const radius = Math.min(w, h) / 2 * (Math.max(0, Math.min(8, num(p[4], 0))) / 8);
        ctx.save();
        beginInk();
        const colour = reverse || reverseAll ? '#ffffff' : white ? '#ffffff' : '#000000';
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, radius);
        if (t2 * 2 < Math.min(w, h)) {
          ctx.roundRect(x + t2, y + t2, w - 2 * t2, h - 2 * t2, Math.max(0, radius - t2));
          ctx.fill('evenodd');
        } else {
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case '^GC': {
        const d = Math.max(3, num(p[0], 3));
        const t2 = Math.max(1, Math.min(d / 2, num(p[1], 1)));
        ctx.save();
        beginInk();
        ctx.fillStyle = reverse || reverseAll || (p[2] ?? 'B').toUpperCase() === 'W' ? '#ffffff' : '#000000';
        ctx.beginPath();
        ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
        if (t2 < d / 2) ctx.arc(x + d / 2, y + d / 2, d / 2 - t2, 0, Math.PI * 2, true);
        ctx.fill();
        ctx.restore();
        break;
      }
      case '^GE': {
        const w = Math.max(3, num(p[0], 3));
        const h = Math.max(3, num(p[1], 3));
        const t2 = Math.max(1, num(p[2], 1));
        ctx.save();
        beginInk();
        ctx.fillStyle = reverse || reverseAll || (p[3] ?? 'B').toUpperCase() === 'W' ? '#ffffff' : '#000000';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        if (t2 < Math.min(w, h) / 2) ctx.ellipse(x + w / 2, y + h / 2, w / 2 - t2, h / 2 - t2, 0, 0, Math.PI * 2, true);
        ctx.fill();
        ctx.restore();
        break;
      }
      case '^GD': {
        const t2 = Math.max(1, num(p[2], 1));
        const w = Math.max(t2, num(p[0], t2));
        const h = Math.max(t2, num(p[1], t2));
        const right = (p[4] ?? 'R').toUpperCase() !== 'L' && p[4] !== '\\';
        ctx.save();
        beginInk();
        ctx.fillStyle = reverse || reverseAll || (p[3] ?? 'B').toUpperCase() === 'W' ? '#ffffff' : '#000000';
        ctx.beginPath();
        if (right) {
          ctx.moveTo(x, y + h);
          ctx.lineTo(x + t2, y + h);
          ctx.lineTo(x + w, y);
          ctx.lineTo(x + w - t2, y);
        } else {
          ctx.moveTo(x, y);
          ctx.lineTo(x + t2, y);
          ctx.lineTo(x + w, y + h);
          ctx.lineTo(x + w - t2, y + h);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        break;
      }
      case '^GF': {
        try {
          const g = decodeGraphicField(t.params);
          const gw = g.bytesPerRow * 8;
          const img = new ImageData(gw, Math.max(1, g.rows));
          const white = reverse || reverseAll;
          for (let i = 0; i < g.bits.length && i < g.bytesPerRow * g.rows; i++) {
            const byte = g.bits[i];
            if (!byte) continue;
            const row = Math.floor(i / g.bytesPerRow);
            const col = (i % g.bytesPerRow) * 8;
            for (let bit = 0; bit < 8; bit++) {
              if (byte & (0x80 >> bit)) {
                const px = (row * gw + col + bit) * 4;
                const v = white ? 255 : 0;
                img.data[px] = v;
                img.data[px + 1] = v;
                img.data[px + 2] = v;
                img.data[px + 3] = 255;
              }
            }
          }
          const tmp = document.createElement('canvas');
          tmp.width = gw;
          tmp.height = Math.max(1, g.rows);
          tmp.getContext('2d')?.putImageData(img, 0, 0);
          ctx.save();
          beginInk();
          ctx.drawImage(tmp, x, y);
          ctx.restore();
        } catch (err) {
          warnings.push(err instanceof Error ? err.message : '^GF could not be decoded');
        }
        break;
      }
      case '^FD':
      case '^FV':
      case '^SN': {
        let data = t.params;
        if (hexIndicator) data = applyFieldHex(data, hexIndicator);
        if (barcode) drawBarcode(barcode, data);
        else drawText(data);
        break;
      }
      case '^FS':
        resetField();
        break;
      default:
        if (BARCODE_CODES.has(t.code)) {
          barcode = { code: t.code, params: p };
        }
        break;
    }
  }
  void byRatio;

  // ^PW: blank out anything right of the print width
  if (printWidth < canvas.width) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(printWidth, 0, canvas.width - printWidth, canvas.height);
  }

  if (invertLabel) {
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d')?.drawImage(canvas, 0, 0);
    ctx.save();
    ctx.translate(canvas.width, canvas.height);
    ctx.rotate(Math.PI);
    ctx.drawImage(copy, 0, 0);
    ctx.restore();
  }

  return { warnings };
}

/** Make the canvas pure black and white, like a thermal printer. */
export function makeBitonal(canvas: HTMLCanvasElement, threshold = 128) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < threshold ? 0 : 255;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** Copy `source` into `target` rotated by 0/90/180/270 degrees clockwise. */
export function rotateInto(source: HTMLCanvasElement, target: HTMLCanvasElement, degrees: number) {
  const quarter = ((Math.round(degrees / 90) % 4) + 4) % 4;
  const swap = quarter % 2 === 1;
  target.width = swap ? source.height : source.width;
  target.height = swap ? source.width : source.height;
  const ctx = target.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.translate(target.width / 2, target.height / 2);
  ctx.rotate((quarter * Math.PI) / 2);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  ctx.restore();
}
