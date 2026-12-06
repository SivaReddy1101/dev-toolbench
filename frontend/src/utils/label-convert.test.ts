import { describe, expect, it } from 'vitest';
import { detectLanguage, eplToZpl, parseCsv, tsplToZpl } from './label-convert';
import { tokenizeZpl } from './zpl';

const EPL = `N
q812
Q1218,24
A50,50,0,4,1,1,N,"Ship to: ACME"
A50,100,0,3,2,2,R,"PRIORITY"
B50,200,0,1,3,6,100,B,"123456789012"
LO40,40,700,4
X30,30,4,780,1180
b50,400,Q,s6,eH,"https://example.com"
P2
`;

const TSPL = `SIZE 100 mm, 150 mm
GAP 3 mm, 0 mm
CLS
TEXT 50,50,"3",0,1,1,"Hello ^ TSPL"
BARCODE 50,120,"128",80,1,0,2,4,"ABC-123"
QRCODE 400,120,H,5,A,0,"QR data"
BOX 20,20,780,1180,3
BAR 20,300,760,4
PRINT 1,3
`;

describe('label language conversion', () => {
  it('detects languages', () => {
    expect(detectLanguage('^XA^FO1,1^FDx^FS^XZ')).toBe('zpl');
    expect(detectLanguage(EPL)).toBe('epl');
    expect(detectLanguage(TSPL)).toBe('tspl');
  });

  it('converts EPL2', () => {
    const { zpl, warnings } = eplToZpl(EPL);
    expect(warnings).toEqual([]);
    expect(zpl).toContain('^PW812');
    expect(zpl).toContain('^LL1218');
    expect(zpl).toContain('^FO50,50^A0N,24,23^FDShip to: ACME^FS');
    expect(zpl).toContain('^FO50,100^A0N,40,40^FR^FDPRIORITY^FS');
    expect(zpl).toContain('^BY3,2.0,100^BCN,100,Y,N,N^FD123456789012^FS');
    expect(zpl).toContain('^FO40,40^GB700,4,4^FS');
    expect(zpl).toContain('^FO30,30^GB750,1150,4^FS');
    expect(zpl).toContain('^BQN,2,6^FDHA,https://example.com^FS');
    expect(zpl).toContain('^PQ2');
    expect(tokenizeZpl(zpl).filter((t) => t.code === '^XA')).toHaveLength(1);
  });

  it('converts TSPL with mm sizes and escapes carets', () => {
    const { zpl, warnings } = tsplToZpl(TSPL, 8);
    expect(warnings).toEqual([]);
    expect(zpl).toContain('^PW800');
    expect(zpl).toContain('^LL1200');
    expect(zpl).toContain('^FO50,50^A0N,24,27^FH_^FDHello _5E TSPL^FS');
    expect(zpl).toContain('^BY2,2.0,80^BCN,80,Y,N,N^FDABC-123^FS');
    expect(zpl).toContain('^FO400,120^BQN,2,5^FDHA,QR data^FS');
    expect(zpl).toContain('^FO20,20^GB760,1160,3,B,0^FS');
    expect(zpl).toContain('^PQ3');
  });

  it('renders EPL2 and TSPL bitmap fonts as monospace ^AD when monospaceBitmap is enabled', () => {
    const eplMono = eplToZpl(EPL, { monospaceBitmap: true });
    expect(eplMono.zpl).toContain('^FO50,50^ADN,24,14^FDShip to: ACME^FS');
    expect(eplMono.zpl).toContain('^FO50,100^ADN,40,24^FR^FDPRIORITY^FS');

    const tsplWithScalableAndBitmap = `SIZE 4,6\nCLS\nTEXT 44,40,"0",0,20,20,"TITLE"\nTEXT 44,150,"3",0,1,1,"MONO"\nPRINT 1`;
    const tsplMono = tsplToZpl(tsplWithScalableAndBitmap, 8, { monospaceBitmap: true });
    expect(tsplMono.zpl).toContain('^A0N,56,56^FDTITLE^FS');
    expect(tsplMono.zpl).toContain('^ADN,24,16^FDMONO^FS');
  });

  it('reports unknown commands', () => {
    expect(tsplToZpl('CLS\nFROB 1,2\nPRINT 1').warnings[0]).toMatch(/FROB/);
  });

  it('parses CSV with quotes, tabs and semicolons', () => {
    expect(parseCsv('name,city\n"Smith, J","New ""York"""\nLee,Pune\n')).toEqual([
      { name: 'Smith, J', city: 'New "York"' },
      { name: 'Lee', city: 'Pune' },
    ]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([{ a: '1', b: '2' }]);
    expect(parseCsv('a;b\n1;2')).toEqual([{ a: '1', b: '2' }]);
  });
});
