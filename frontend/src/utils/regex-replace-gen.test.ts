import { describe, expect, it } from 'vitest';
import {
  buildReplaceSnippets,
  synthesizeFromTextBlocks,
  synthesizeRegexReplace,
} from './regex-replace-gen';

describe('regex-replace-gen', () => {
  it('synthesizes date reformatting (YYYY-MM-DD -> DD/MM/YYYY)', () => {
    const candidates = synthesizeRegexReplace([
      { input: '2026-12-05', output: '05/12/2026' },
      { input: '2025-01-19', output: '19/01/2025' },
    ]);

    expect(candidates.length).toBeGreaterThan(0);
    const best = candidates[0];
    expect(best.matchedCount).toBe(2);
    expect(best.results.every((r) => r.passed)).toBe(true);

    const re = new RegExp(best.find, best.flags);
    expect('2024-07-04'.replace(re, best.replace)).toBe('04/07/2024');
  });

  it('synthesizes substring extraction between delimiters', () => {
    const candidates = synthesizeRegexReplace([
      { input: 'Jane <jane@example.com>', output: 'jane@example.com' },
      { input: 'Bob <bob@toolbench.dev>', output: 'bob@toolbench.dev' },
    ]);

    expect(candidates.length).toBeGreaterThan(0);
    const best = candidates[0];
    expect(best.matchedCount).toBe(2);
    const re = new RegExp(best.find, best.flags);
    expect('Alice <alice@test.org>'.replace(re, best.replace)).toBe('alice@test.org');
  });

  it('generates Notepad++, VS Code, JS, and Python snippets', () => {
    const candidates = synthesizeRegexReplace([
      { input: 'John Doe', output: 'Doe, John' },
    ]);
    const snippets = buildReplaceSnippets(candidates[0]);
    expect(snippets.notepadPlusPlus.find).toBe(candidates[0].find);
    expect(snippets.python).toContain('re.sub');
    expect(snippets.javascript).toContain('.replace(');
  });

  it('writes Python raw strings without doubled backslashes', () => {
    const snippets = buildReplaceSnippets({
      ...synthesizeRegexReplace([{ input: 'John Doe', output: 'Doe, John' }])[0],
      find: '^(\\w+)\\s+a/b$',
      replace: '$2, $1',
      flags: 'gm',
    });
    expect(snippets.python).toBe("re.sub(r'^(\\w+)\\s+a/b$', r'\\g<2>, \\g<1>', text, flags=re.MULTILINE)");
    expect(snippets.javascript).toBe("text.replace(/^(\\w+)\\s+a\\/b$/gm, '$2, $1')");
  });

  it('treats a candidate without flags as every match, line by line, in Python too', () => {
    const best = synthesizeFromTextBlocks('2026-12-05\n2025-01-19', '05/12/2026\n19/01/2025')[0];
    const py = buildReplaceSnippets(best).python;
    expect(py).toContain('flags=re.MULTILINE');
    expect(py).not.toContain('count=1');
  });

  it('returns empty array when no inputs are provided', () => {
    expect(synthesizeRegexReplace([])).toEqual([]);
    expect(synthesizeRegexReplace([{ input: '', output: '' }])).toEqual([]);
  });

  it('synthesizes regexes from multi-line text blocks (line-by-line and whole-block)', () => {
    const lineRes = synthesizeFromTextBlocks(
      '2026-12-05\n2025-01-19',
      '05/12/2026\n19/01/2025',
    );
    expect(lineRes.length).toBeGreaterThan(0);
    expect(lineRes[0].matchedCount).toBe(2);

    const joinRes = synthesizeFromTextBlocks('apple\nbanana\ncherry', 'apple, banana, cherry');
    expect(joinRes.some((c) => c.find === '\\r?\\n' && c.replace === ', ')).toBe(true);

    const blankRes = synthesizeFromTextBlocks('line1\n\nline2', 'line1\nline2');
    expect(blankRes.some((c) => c.id === 'block-remove-blank-lines')).toBe(true);

    const tabRes = synthesizeFromTextBlocks('a\tb\tc', 'a, b, c');
    expect(tabRes.some((c) => c.find === '\\t' && c.replace === ', ')).toBe(true);

    const joinTabRes = synthesizeFromTextBlocks('a\nb\nc', 'a\tb\tc');
    expect(joinTabRes.some((c) => c.find === '\\r?\\n' && c.replace === '\\t')).toBe(true);
  });
});
