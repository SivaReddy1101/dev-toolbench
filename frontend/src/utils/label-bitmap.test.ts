import { describe, expect, it } from 'vitest';
import { displayCode, findBinary, latin1Bytes } from './label-bitmap';
import { eplToZpl, tsplToZpl } from './label-convert';
import { modelToEpl, modelToTspl, type LabelModel } from './label-model';
import { decodeGraphicField } from './zpl';

// 16×3 dots: a black row, a row with 0x0A bytes (a line break when read as text), a white row
const GF = '^GFA,6,6,2,FFFFF5F5' + '0000';
const model: LabelModel = { widthDots: 400, heightDots: 200, header: [], footer: [], elements: [{ id: 'i', type: 'image', x: 20, y: 30, gf: GF, w: 16, h: 3 }] };
const bitsOf = (zpl: string) => [...decodeGraphicField(zpl.match(/\^GF([^^]+)/)![1]).bits];

describe('images in EPL and TSPL', () => {
  it('writes EPL GW with inverted binary data and reads it back', () => {
    const { code, warnings } = modelToEpl(model);
    expect(warnings).toEqual([]);
    const at = code.indexOf('GW20,30,2,3,');
    expect(at).toBeGreaterThan(-1);
    const data = code.slice(at + 'GW20,30,2,3,'.length, at + 'GW20,30,2,3,'.length + 6);
    expect([...data].map((c) => c.charCodeAt(0))).toEqual([0x00, 0x00, 0x0a, 0x0a, 0xff, 0xff]);
    expect(bitsOf(eplToZpl(code).zpl)).toEqual([0xff, 0xff, 0xf5, 0xf5, 0, 0]);
  });

  it('writes TSPL BITMAP and reads it back', () => {
    const { code } = modelToTspl(model);
    expect(code).toContain('BITMAP 20,30,2,3,0,');
    expect(bitsOf(tsplToZpl(code).zpl)).toEqual([0xff, 0xff, 0xf5, 0xf5, 0, 0]);
  });

  it('shows a note instead of the bytes and saves one byte per character', () => {
    const { code } = modelToEpl(model);
    expect(findBinary(code, 'epl')).toHaveLength(1);
    expect(displayCode(code, 'epl')).toContain('GW20,30,2,3,«6 bytes of image data»');
    expect(displayCode(code, 'epl')).toContain('P1');
    expect(latin1Bytes('Aÿ\u0000').length).toBe(3);
    expect([...latin1Bytes('Aÿ')]).toEqual([0x41, 0xff]);
  });
});
