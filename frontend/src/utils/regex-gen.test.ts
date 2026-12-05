import { describe, expect, it } from 'vitest';
import { blockSource, buildPattern, describe as explain, findMatches, inferFromExamples, newBlock, snippets } from './regex-gen';

describe('regex builder', () => {
  it('builds patterns from blocks', () => {
    const blocks = [
      newBlock('text', { value: 'INV-' }),
      newBlock('digit', { repeat: { kind: 'exactly', min: 4 }, capture: true, name: 'num' }),
      newBlock('oneOf', { value: '-/', repeat: { kind: 'optional' } }),
      newBlock('choice', { value: 'paid, open' }),
    ];
    expect(buildPattern(blocks)).toBe('^INV-(?<num>\\d{4})[/-]?(?:paid|open)$');
    expect(buildPattern(blocks, 'find')).toBe('INV-(?<num>\\d{4})[/-]?(?:paid|open)');
    expect(new RegExp(buildPattern(blocks)).test('INV-2024/paid')).toBe(true);
  });

  it('groups multi-character text before a quantifier and escapes specials', () => {
    expect(blockSource(newBlock('text', { value: 'a.b', repeat: { kind: 'oneOrMore' } }))).toBe('(?:a\\.b)+');
    expect(blockSource(newBlock('text', { value: 'x', repeat: { kind: 'between', min: 2, max: 3 } }))).toBe('x{2,3}');
    expect(blockSource(newBlock('noneOf', { value: ']^' }))).toBe('[^\\]\\^]');
    expect(blockSource(newBlock('letter', { repeat: { kind: 'atLeast', min: 2, lazy: true } }))).toBe('[A-Za-z]{2,}?');
    expect(blockSource(newBlock('text', { value: '' }))).toBe('');
  });

  it('explains blocks in plain English', () => {
    const lines = explain([newBlock('digit', { repeat: { kind: 'between', min: 1, max: 3 } }), newBlock('text', { value: '.' })], 'whole');
    expect(lines).toEqual(['The whole text must be:', '1 to 3 digits', 'the text “.”', 'and nothing else.']);
  });

  it('writes code that keeps the pattern intact', () => {
    const s = Object.fromEntries(snippets('(?<y>\\d{4})/x', 'gi').map((x) => [x.lang, x.code]));
    expect(s.JavaScript).toContain('/(?<y>\\d{4})\\/x/gi');
    expect(s.Python).toContain('r"(?P<y>\\d{4})/x", re.IGNORECASE');
    expect(s.Java).toContain('"(?<y>\\\\d{4})/x", Pattern.CASE_INSENSITIVE');
    expect(s.Go).toContain('`(?i)(?P<y>\\d{4})/x`');
  });

  it('finds matches for highlighting and reports bad patterns', () => {
    expect(findMatches('\\d+', 'g', 'a1 b22 c').matches.map((m) => m[0])).toEqual(['1', '22']);
    expect(findMatches('(', 'g', 'x').error).toBeTruthy();
  });
});

describe('regex from examples', () => {
  it('works out invoice numbers and keeps the shared prefix', () => {
    const c = inferFromExamples(['INV-2024-001', 'INV-2023-117', 'INV-2025-042']);
    expect(c[0].ok).toBe(true);
    expect(c[0].body).toBe('INV-\\d{4}-\\d{3}');
    expect(c[0].blocks?.length).toBeGreaterThan(0);
  });

  it('suggests a known pattern when one fits', () => {
    const c = inferFromExamples(['a.b@example.com', 'someone@test.org']);
    expect(c[0].id).toBe('lib-email');
  });

  it('merges different separators and length ranges', () => {
    const c = inferFromExamples(['12/05/2024', '1-5-2024']);
    const shape = c.find((x) => x.id === 'balanced')!;
    expect(shape.body).toBe('\\d{1,2}[/-]\\d{1,2}[/-]\\d{4}');
    expect(shape.ok).toBe(true);
  });

  it('respects examples that must not match', () => {
    const c = inferFromExamples(['ab12', 'cd34'], ['ab1234']);
    expect(c[0].ok).toBe(true);
    expect(new RegExp(`^(?:${c[0].body})$`).test('ab1234')).toBe(false);
    expect(c.every((x) => x.matched.every(Boolean))).toBe(true);
  });

  it('handles examples with different shapes and always offers the exact list', () => {
    const c = inferFromExamples(['abc', '12-34']);
    expect(c.every((x) => x.matched.every(Boolean))).toBe(true);
    const exact = c.find((x) => x.id === 'exact')!;
    expect(exact.body).toBe('(?:12-34|abc)');
  });

  it('generalises an example that has a shape of its own, and keeps digits as digits when loose', () => {
    const c = inferFromExamples(['jo@site.com', 'ann.lee@mail.co.uk']);
    expect(c.find((x) => x.id === 'balanced')!.body).not.toContain('site');
    const loose = inferFromExamples(['+44 7700 900123', '+1 415 555 0101']).find((x) => x.id === 'loose')!;
    expect(loose.body).toContain('\\+\\d+\\s+\\d+');
  });

  it('returns nothing without examples', () => {
    expect(inferFromExamples(['', ''])).toEqual([]);
  });
});
