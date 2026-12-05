import { describe, expect, it } from 'vitest';
import { decodeAny, encodeText, writeAs } from '../utils/unicode-notation';
import converter from './encoding/unicode-converter';
import entities from './encoding/html-entities';
import { makeList } from './text/bullet-list';
import { styleText, toPlain, STYLE_IDS } from './text/unicode-fonts';
import { SYMBOL_GROUPS } from '../data/symbols';
import { ENTITY_TO_CODE } from '../data/html-entity-names';

describe('unicode notation', () => {
  it('writes & in every notation', () => {
    expect(writeAs('&', 'codepoint')).toBe('U+0026');
    expect(writeAs('&', 'html-named')).toBe('&amp;');
    expect(writeAs('&', 'html-dec')).toBe('&#38;');
    expect(writeAs('&', 'html-hex')).toBe('&#x26;');
    expect(writeAs('&', 'css')).toBe('\\26');
    expect(writeAs('&', 'js')).toBe('\\u0026');
    expect(writeAs('&', 'url')).toBe('%26');
    expect(writeAs('€', 'utf8-hex')).toBe('E2 82 AC');
    expect(writeAs('😀', 'js')).toBe('\\uD83D\\uDE00');
    expect(writeAs('😀', 'python')).toBe('\\U0001f600');
  });

  it('decodes a mix of notations', () => {
    const r = decodeAny('Fish &amp; Chips \\u2022 caf\\u00e9 %E2%82%B9 U+1F600 &#x2713; &hellip; \\uD83D\\uDE00 \\u{1F44D}');
    expect(r.text).toBe('Fish & Chips • café ₹ 😀 ✓ … 😀 👍');
    expect(r.unknown).toEqual([]);
  });

  it('round-trips text through every notation', () => {
    const text = 'Café & “quotes” • ₹ 😀';
    for (const id of ['html-named', 'html-dec', 'html-hex', 'js', 'js-es6', 'python', 'url'] as const) {
      expect(decodeAny(encodeText(text, id, true)).text, id).toBe(text);
    }
  });

  it('converter explains characters and decodes escapes automatically', async () => {
    const explained = await converter.run('&', { mode: 'auto', target: 'html-named', keepAscii: true, css: false });
    expect(explained.output).toContain('&amp;');
    expect(explained.output).toContain('U+0026');
    const decoded = await converter.run('&lt;b&gt;', { mode: 'auto', target: 'html-named', keepAscii: true, css: false });
    expect(decoded.output.startsWith('<b>')).toBe(true);
  });

  it('html entity table is complete and case-sensitive', async () => {
    expect(Object.keys(ENTITY_TO_CODE).length).toBeGreaterThan(250);
    expect(ENTITY_TO_CODE.Eacute).toBe(201);
    expect(ENTITY_TO_CODE.eacute).toBe(233);
    const r = await entities.run('&Eacute;&eacute; &sup2; &bull; &frac12; &euro;', { direction: 'decode', scope: 'special' });
    expect(r.output).toBe('Éé ² • ½ €');
    const e = await entities.run('Café – €', { direction: 'encode', scope: 'named' });
    expect(e.output).toBe('Caf&eacute; &ndash; &euro;');
  });
});

describe('bullet lists', () => {
  it('nests by indentation', () => {
    expect(makeList('A\n  B\n  C\nD', 'dot', { start: 1, indent: 2, keepBlank: false, remove: false })).toBe('• A\n  ◦ B\n  ◦ C\n• D');
  });
  it('numbers outlines and legal style', () => {
    expect(makeList('A\n  B\n  C\nD', 'num', { start: 1, indent: 2, keepBlank: false, remove: false })).toBe('1. A\n  a. B\n  b. C\n2. D');
    expect(makeList('A\n  B\nC', 'decimal', { start: 1, indent: 2, keepBlank: false, remove: false })).toBe('1. A\n  1.1 B\n2. C');
  });
  it('replaces and removes existing bullets', () => {
    expect(makeList('- one\n* two\n3) three', 'check', { start: 1, indent: 2, keepBlank: false, remove: false })).toBe('✓ one\n✓ two\n✓ three');
    expect(makeList('1. one\n• two', 'dot', { start: 1, indent: 2, keepBlank: false, remove: true })).toBe('one\ntwo');
  });
  it('makes HTML lists', () => {
    expect(makeList('a\n  b', 'html', { start: 1, indent: 2, keepBlank: false, remove: false })).toBe('<ul>\n  <li>a</li>\n  <ul>\n    <li>b</li>\n  </ul>\n</ul>');
  });
});

describe('unicode fonts', () => {
  it('styles text and handles Unicode holes', () => {
    expect(styleText('Ab1', 'bold')).toBe('𝐀𝐛𝟏');
    expect(styleText('h', 'italic')).toBe('ℎ');
    expect(styleText('BR', 'script')).toBe('ℬℛ');
    expect(styleText('ok', 'circled')).toBe('ⓞⓚ');
  });
  it('turns every style back into plain text', () => {
    for (const s of STYLE_IDS) {
      if (s === 'superscript' || s === 'subscript') continue; // not every letter exists there
      const back = toPlain(styleText('Hello World', s));
      expect(back.toLowerCase(), s).toBe('hello world');
    }
  });
});

describe('symbols', () => {
  it('every symbol is one visible or named character', () => {
    for (const g of SYMBOL_GROUPS) {
      for (const s of g.symbols) {
        expect([...s.ch].length, `${g.id}: ${s.name}`).toBe(1);
        expect(s.name.length).toBeGreaterThan(1);
      }
    }
    expect(SYMBOL_GROUPS.find((g) => g.id === 'bullets')!.symbols.some((s) => s.ch === '•')).toBe(true);
  });
});
