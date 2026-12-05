import { describe, expect, it } from 'vitest';
import phone from './text/phone-parser';
import art from './text/ascii-art';
import mac from './network/mac-vendor';
import zh from './text/chinese-convert';
import sub from './text/substring-code';
import { getDefaultOptions } from './types';
import { joinParts, splitByLines, splitBySize, splitIntoCount } from '../utils/file-split';

const o = (tool: typeof phone, extra: Record<string, unknown> = {}) => ({ ...getDefaultOptions(tool), ...extra }) as never;

describe('phone numbers', () => {
  it('parses and formats', async () => {
    const r = await phone.run('+44 20 7946 0958\n9876543210', o(phone, { country: 'IN' }));
    expect(r.output).toContain('United Kingdom (GB), +44');
    expect(r.output).toContain('E.164          +442079460958');
    expect(r.output).toContain('+91 98765 43210');
    expect(r.output).toContain('Mobile');
  });
  it('finds numbers in text and outputs E.164 only', async () => {
    const r = await phone.run('Call +1 415-555-2671 or +44 20 7946 0958 today', o(phone, { mode: 'find', output: 'E.164' }));
    expect(r.output).toBe('+14155552671\n+442079460958');
  });
  it('explains bad input', async () => {
    const r = await phone.run('12', o(phone, { country: '' }));
    expect(r.output).toContain('✗');
  });
});

describe('ascii art', () => {
  it('draws with a chosen font and as a comment', async () => {
    const r = await art.run('Hi', o(art, { font: 'Standard', comment: '#' }));
    expect(r.error).toBeUndefined();
    expect(r.output.split('\n')[0].startsWith('# ')).toBe(true);
    expect(r.output).toContain('|_|');
  });
  it('previews several fonts', async () => {
    const r = await art.run('A', o(art));
    expect(r.output).toContain('── Slant ──');
  });
});

describe('MAC vendor', () => {
  it('finds Cisco and flags random addresses', async () => {
    const r = await mac.run('00:00:0C:12:34:56\nDA:A1:19:00:00:01\nnot-a-mac', o(mac));
    expect(r.output).toMatch(/Vendor\s+Cisco/i);
    expect(r.output).toContain('locally administered');
    expect(r.output).toContain('✗ not-a-mac');
  }, 20000);
});

describe('Chinese', () => {
  it('pinyin with tones, numbers and initials', async () => {
    expect((await zh.run('汉字', o(zh))).output).toBe('hàn zì');
    expect((await zh.run('汉字', o(zh, { action: 'pinyin-num' }))).output).toBe('han4 zi4');
    expect((await zh.run('汉字', o(zh, { action: 'pinyin-first' }))).output).toBe('h z');
    expect((await zh.run('汉字', o(zh, { action: 'pinyin-pair' }))).output).toBe('汉(hàn)字(zì)');
  });
  it('simplified ↔ traditional with Taiwan phrases', async () => {
    expect((await zh.run('软件', o(zh, { action: 's2tw' }))).output).toBe('軟體');
    expect((await zh.run('汉语', o(zh, { action: 's2t' }))).output).toBe('漢語');
    expect((await zh.run('軟體', o(zh, { action: 't2s' }))).output).toBe('软件');
  });
});

describe('substring', () => {
  it('picks by range, between and last N', async () => {
    expect((await sub.run('INV-2026-000123', o(sub, { mode: 'range', start: 4, end: 8 }))).output).toContain('Result     "2026"');
    expect((await sub.run('a role=admin; b', o(sub, { mode: 'between', after: 'role=', before: ';' }))).output).toContain('"admin"');
    const last = await sub.run('4111111111111111', o(sub, { mode: 'last', end: 4 }));
    expect(last.output).toContain('"1111"');
    expect(last.output).toContain('text.slice(12, 16)');
    expect(last.output).toContain('=MID(A1, 13, 4)');
  });
});

describe('file splitter', () => {
  it('splits CSV by lines with the header repeated, and by size, and joins back', () => {
    const csv = 'id,name\n1,a\n2,b\n3,c\n';
    const parts = splitByLines('data.csv', csv, 2, true);
    expect(parts.map((p) => p.name)).toEqual(['data.part1.csv', 'data.part2.csv']);
    expect(new TextDecoder().decode(parts[1].bytes)).toBe('id,name\n3,c\n');
    const bytes = new Uint8Array(Array.from({ length: 2500 }, (_, i) => i % 251));
    const bySize = splitBySize('x.bin', bytes, 1000);
    expect(bySize.map((p) => p.bytes.length)).toEqual([1000, 1000, 500]);
    expect(joinParts([...bySize].reverse())).toEqual(bytes);
    expect(splitIntoCount('x.bin', bytes, 3)).toHaveLength(3);
  });
});
