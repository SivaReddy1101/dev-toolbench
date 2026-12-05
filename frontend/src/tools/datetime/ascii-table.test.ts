import { describe, expect, it } from 'vitest';
import { asciiRow, asciiRows } from './ascii-table';

describe('ascii-table', () => {
  it('describes printable ASCII', () => {
    const a = asciiRow(65);
    expect(a.hex).toBe('0x41');
    expect(a.desc).toBe('Uppercase A');
    expect(a.bin).toBe('01000001');
    expect(asciiRow(38).html).toBe('&amp;');
  });

  it('describes control characters with escapes and Ctrl keys', () => {
    const lf = asciiRow(10);
    expect(lf.desc).toContain('Line Feed');
    expect(lf.escape).toBe('\\n');
    expect(lf.keys).toBe('Ctrl+J');
    expect(lf.group).toBe('control');
  });

  it('knows extended characters in both charsets', () => {
    expect(asciiRow(0x80, 'cp1252').ch).toBe('€');
    expect(asciiRow(0x80, 'latin1').ch).toBe('');
    const e = asciiRow(233);
    expect(e.ch).toBe('é');
    expect(e.html).toBe('&eacute;');
    expect(e.keys).toBe('Alt+0233');
    expect(e.desc).toBe('Small E with acute');
    expect(asciiRows()).toHaveLength(256);
  });
});
