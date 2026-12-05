import { describe, expect, it } from 'vitest';
import {
  expandAcsHex,
  decodeGraphicField,
  formatZpl,
  gs1CheckDigit,
  imageToGfa,
  lintZpl,
  splitLabels,
  tokenAt,
  tokenizeZpl,
} from './zpl';

describe('tokenizeZpl', () => {
  it('splits commands and keeps ^FD data intact', () => {
    const t = tokenizeZpl('^XA^FO10,20^A0N,30,30^FDHello, world~ok^FS^XZ');
    expect(t.map((x) => x.code)).toEqual(['^XA', '^FO', '^A', '^FD', '^FS', '^XZ']);
    expect(t[2].params).toBe('0N,30,30');
    expect(t[3].params).toBe('Hello, world~ok');
  });

  it('finds the command under the caret', () => {
    const src = '^XA^FO10,20^FDx^FS^XZ';
    expect(tokenAt(src, 5)?.code).toBe('^FO');
  });
});

describe('splitLabels', () => {
  it('returns one block per ^XA…^XZ', () => {
    const blocks = splitLabels('^XA^FDa^FS^XZ\n^XA^FDb^FS^XZ');
    expect(blocks).toHaveLength(2);
    expect(blocks[1].zpl).toContain('^FDb');
  });
});

describe('formatZpl', () => {
  it('puts one field per line', () => {
    expect(formatZpl('^XA^CF0,30^FO10,10^FDa^FS^FO10,50^GB100,2,2^FS^XZ')).toBe(
      '^XA\n^CF0,30\n^FO10,10^FDa^FS\n^FO10,50^GB100,2,2^FS\n^XZ',
    );
  });
});

describe('lintZpl', () => {
  it('reports unknown commands, missing ^FS and fields off the label', () => {
    const msgs = lintZpl('^XA^FO10,10^FDa^FO900,10^FDb^FS^QQ1^XZ', 812, 1218).map((m) => m.message);
    expect(msgs.some((m) => m.includes('missing its ^FS'))).toBe(true);
    expect(msgs.some((m) => m.includes('outside'))).toBe(true);
    expect(msgs.some((m) => m.includes('Unknown command ^QQ'))).toBe(true);
  });

  it('is quiet for a clean label', () => {
    expect(lintZpl('^XA^CI28^FO10,10^A0N,30,30^FDok^FS^XZ', 812, 1218)).toEqual([]);
  });
});

describe('^GF graphic fields', () => {
  it('expands ACS compression', () => {
    // 2-byte rows: "IF" = F three times (I = 3), "," pads the row with 0, ":" repeats the row
    expect(expandAcsHex('IF,:', 2)).toBe('FFF0' + 'FFF0');
    expect(expandAcsHex('!', 1)).toBe('FF');
  });

  it('round-trips an image through imageToGfa and decodeGraphicField', () => {
    const w = 10;
    const h = 3;
    const rgba = new Uint8ClampedArray(w * h * 4).fill(255);
    // black pixel at (0,0) and (9,2)
    for (const [x, y] of [
      [0, 0],
      [9, 2],
    ]) {
      const p = (y * w + x) * 4;
      rgba[p] = rgba[p + 1] = rgba[p + 2] = 0;
    }
    const gfa = imageToGfa(rgba, w, h);
    expect(gfa.startsWith('^GFA,6,6,2,')).toBe(true);
    const g = decodeGraphicField(gfa.slice(3));
    expect(Array.from(g.bits)).toEqual([0x80, 0, 0, 0, 0, 0x40]);
  });
});

describe('gs1CheckDigit', () => {
  it('computes EAN-13 and UPC-A check digits', () => {
    expect(gs1CheckDigit('590123412345')).toBe('7');
    expect(gs1CheckDigit('03600029145')).toBe('2');
  });
});
