import { describe, expect, it } from 'vitest';
import { decodeText, encodeText, unstorable } from './text-file';

const bytes = (...b: number[]) => new Uint8Array(b);
const roundTrip = (b: Uint8Array) => {
  const d = decodeText(b);
  return [...encodeText(d.text, d)];
};

describe('text files keep their encoding and line endings', () => {
  it('reads UTF-8 with CRLF and writes it back unchanged', () => {
    const b = new TextEncoder().encode('<a>\r\n  café\r\n</a>\r\n');
    const d = decodeText(b);
    expect(d).toMatchObject({ encoding: 'UTF-8', bom: false, eol: 'CRLF', mixedEol: false, text: '<a>\n  café\n</a>\n' });
    expect(roundTrip(b)).toEqual([...b]);
  });

  it('keeps a UTF-8 byte-order mark', () => {
    const b = bytes(0xef, 0xbb, 0xbf, 0x68, 0x69);
    expect(decodeText(b)).toMatchObject({ encoding: 'UTF-8', bom: true, text: 'hi' });
    expect(roundTrip(b)).toEqual([...b]);
  });

  it('reads UTF-16 LE and BE, with or without BOM', () => {
    const le = bytes(0xff, 0xfe, 0x3c, 0, 0x61, 0, 0x0d, 0, 0x0a, 0);
    expect(decodeText(le)).toMatchObject({ encoding: 'UTF-16LE', bom: true, eol: 'CRLF', text: '<a\n' });
    expect(roundTrip(le)).toEqual([...le]);
    const be = bytes(0xfe, 0xff, 0, 0x3c, 0, 0x62);
    expect(decodeText(be)).toMatchObject({ encoding: 'UTF-16BE', text: '<b' });
    expect(roundTrip(be)).toEqual([...be]);
    const noBom = bytes(0x3c, 0, 0x3f, 0, 0x78, 0);
    expect(decodeText(noBom)).toMatchObject({ encoding: 'UTF-16LE', bom: false, text: '<?x' });
  });

  it('reads Windows-1252 when the file is not UTF-8 or says so', () => {
    const b = bytes(0x63, 0x61, 0x66, 0xe9, 0x20, 0x80, 0x0a); // "café €\n"
    const d = decodeText(b);
    expect(d).toMatchObject({ encoding: 'windows-1252', text: 'café €\n', eol: 'LF' });
    expect(roundTrip(b)).toEqual([...b]);
    const declared = new TextEncoder().encode('<?xml version="1.0" encoding="windows-1252"?><a/>');
    expect(decodeText(declared).encoding).toBe('windows-1252');
    expect(unstorable('café ✓ €', 'windows-1252')).toEqual(['✓']);
  });

  it('notices mixed line endings', () => {
    expect(decodeText(new TextEncoder().encode('a\r\nb\r\nc\n'))).toMatchObject({ eol: 'CRLF', mixedEol: true, text: 'a\nb\nc\n' });
  });
});
