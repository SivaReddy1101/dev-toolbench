import { describe, expect, it } from 'vitest';
import { convertLabel, modelToEpl, modelToTspl, modelToZpl, pickEplFont, zplToModel } from './label-model';
import { detectLanguage, toZpl } from './label-convert';
import { commandAt, lintLabelCode } from './label-docs';
import { LABEL_TEMPLATES } from '../data/label-templates';

const ship = LABEL_TEMPLATES.find((t) => t.id === 'zpl-shipping-4x6')!.code;

describe('zplToModel', () => {
  it('reads text, barcodes, QR, boxes and keeps variables', () => {
    const m = zplToModel(ship);
    const types = m.elements.map((e) => e.type);
    expect(types).toContain('text');
    expect(types).toContain('barcode');
    expect(types).toContain('qr');
    expect(types).toContain('box');
    expect(types).not.toContain('raw');
    expect(m.header).toContain('^CI28');
    const bc = m.elements.find((e) => e.type === 'barcode');
    expect(bc).toMatchObject({ x: 80, y: 830, symbology: 'code128', data: '{tracking}', height: 200, module: 3, human: true });
    const qr = m.elements.find((e) => e.type === 'qr');
    expect(qr).toMatchObject({ mag: 6, ecc: 'Q', data: 'https://track.local/{tracking}' });
    const block = m.elements.find((e) => e.type === 'text' && e.blockWidth > 0);
    expect(block).toMatchObject({ blockWidth: 480, text: '{address}\n{city_state_zip}' });
  });

  it('round-trips through ZPL without losing fields', () => {
    const a = zplToModel(ship);
    const b = zplToModel(modelToZpl(a));
    const strip = (m: typeof a) => m.elements.map(({ id: _id, ...rest }) => rest);
    expect(strip(b)).toEqual(strip(a));
  });

  it('keeps commands it does not model as raw ZPL', () => {
    const m = zplToModel('^XA^FO10,10^GD100,100,3,B,R^FS^FO20,20^A0N,30,30^FDHi^FS^PQ3^XZ');
    expect(m.elements[0]).toMatchObject({ type: 'raw', zpl: '^FO10,10^GD100,100,3,B,R^FS' });
    expect(m.footer).toEqual(['^PQ3']);
    expect(modelToZpl(m)).toContain('^GD100,100,3,B,R');
  });

  it('decodes ^FH hex and re-encodes carets safely', () => {
    const m = zplToModel('^XA^FO0,0^A0N,20,20^FH_^FDA_5EB^FS^XZ');
    expect(m.elements[0]).toMatchObject({ type: 'text', text: 'A^B' });
    expect(modelToZpl(m)).toContain('^FH_^FDA_5EB^FS');
  });
});

describe('emitting EPL and TSPL', () => {
  const m = zplToModel(ship);
  it('writes a complete EPL label', () => {
    const { code } = modelToEpl(m);
    const lines = code.split('\n');
    expect(lines.slice(0, 3)).toEqual(['N', 'q812', 'Q1218,24']);
    expect(lines.at(-1)).toBe('P1');
    expect(code).toContain('B80,830,0,1,3,6,200,B,"{tracking}"');
    expect(code).toMatch(/^b560,530,Q,m2,s6,eQ,"https:\/\/track\.local\/\{tracking\}"$/m);
    expect(detectLanguage(code)).toBe('epl');
  });
  it('writes a complete TSPL label', () => {
    const { code } = modelToTspl(m, 8);
    expect(code.split('\n')[0]).toBe('SIZE 4,6');
    expect(modelToTspl({ ...m, widthDots: 400, heightDots: 200 }, 8).code.split('\n')[0]).toBe('SIZE 50 mm,25 mm');
    expect(code).toContain('CLS');
    expect(code).toContain('BARCODE 80,830,"128",200,1,0,3,6,"{tracking}"');
    expect(code).toContain('QRCODE 560,530,Q,6,A,0,"https://track.local/{tracking}"');
    expect(code.trim().endsWith('PRINT 1')).toBe(true);
    expect(detectLanguage(code)).toBe('tspl');
  });
  it('picks an EPL font close to the ZPL size', () => {
    expect(pickEplFont(40, 40)).toEqual({ font: '3', hm: 2, vm: 2 });
    expect(pickEplFont(24, 14)).toEqual({ font: '4', hm: 1, vm: 1 });
  });
  it('escapes quotes the way each printer expects', () => {
    const q = zplToModel('^XA^FO1,1^A0N,20,20^FDSay "hi"^FS^XZ');
    expect(modelToEpl(q).code).toContain('"Say \\"hi\\""');
    expect(modelToTspl(q).code).toContain('"Say \\["]hi\\["]"');
    // and the readers understand them again
    expect(toZpl(modelToTspl(q).code, 'tspl').zpl).toContain('^FDSay "hi"^FS');
    expect(toZpl(modelToEpl(q).code, 'epl').zpl).toContain('^FDSay "hi"^FS');
  });
});

describe('convertLabel', () => {
  it('converts every template into every other language and back to ZPL', () => {
    for (const t of LABEL_TEMPLATES) {
      for (const to of ['zpl', 'epl', 'tspl'] as const) {
        const r = convertLabel(t.code, t.lang, to);
        expect(r.code.length, `${t.id} → ${to}`).toBeGreaterThan(10);
        expect(detectLanguage(r.code), `${t.id} → ${to}`).toBe(to);
        // variables survive the conversion
        for (const v of Object.keys(t.defaults)) expect(r.code, `${t.id} → ${to} keeps {${v}}`).toContain(`{${v}}`);
      }
    }
  });
  it('keeps the number of labels', () => {
    const two = LABEL_TEMPLATES.find((t) => t.id === 'epl-two-labels')!.code;
    expect(convertLabel(two, 'epl', 'tspl').code.match(/PRINT 1/g)).toHaveLength(2);
    expect(convertLabel(two, 'epl', 'zpl').code.match(/\^XA/g)).toHaveLength(2);
  });
  it('keeps white-on-black text visible in TSPL (invert, draw, invert)', () => {
    const epl = LABEL_TEMPLATES.find((t) => t.id === 'epl-shipping-4x6')!.code;
    const lines = convertLabel(epl, 'epl', 'tspl').code.split('\n');
    const i = lines.findIndex((l) => l.includes('"PRIORITY SHIPPING"'));
    expect(lines[i - 1]).toMatch(/^REVERSE /);
    expect(lines[i + 1]).toBe(lines[i - 1]);
  });
  it('returns the code unchanged for the same language', () => {
    expect(convertLabel('N\nP1', 'epl', 'epl').code).toBe('N\nP1');
  });
});

describe('templates', () => {
  it('every template is detected as its own language and previews without warnings', () => {
    for (const t of LABEL_TEMPLATES) {
      expect(detectLanguage(t.code), t.id).toBe(t.lang);
      expect(toZpl(t.code, t.lang).warnings, t.id).toEqual([]);
      expect(lintLabelCode(t.code, t.lang), t.id).toEqual([]);
    }
  });
  it('right-aligned TSPL text ends at its x position', () => {
    const z = toZpl('SIZE 50 mm,25 mm\nCLS\nTEXT 380,22,"0",0,11,11,3,"$9"\nPRINT 1', 'tspl').zpl;
    expect(z).toContain('^FO0,22');
    expect(z).toContain('^FB380,1,0,R');
  });
});

describe('label docs', () => {
  it('finds the command under the caret in each language', () => {
    expect(commandAt('N\nA50,40,0,4,1,1,N,"X"', 4, 'epl')?.doc?.name).toBe('Text');
    expect(commandAt('N\nLO20,20,4,4', 4, 'epl')?.code).toBe('LO');
    expect(commandAt('CLS\nBARCODE 1,2,"128",50,1,0,2,2,"A"', 6, 'tspl')?.doc?.name).toBe('Barcode');
    expect(commandAt('^XA^FO10,10^XZ', 5, 'zpl')?.code).toBe('^FO');
  });
  it('warns about missing print commands', () => {
    expect(lintLabelCode('N\nA1,1,0,1,1,1,N,"x"', 'epl').join(' ')).toMatch(/No P command/);
    expect(lintLabelCode('SIZE 2,1\nTEXT 1,1,"1",0,1,1,"x"', 'tspl').join(' ')).toMatch(/CLS[\s\S]*PRINT/);
  });
});
