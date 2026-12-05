import { describe, expect, it } from 'vitest';
import sqlInClauseTool from './sql-in-clause';
import { getDefaultOptions } from '../types';

const run = (input: string, opts: Record<string, string | number | boolean> = {}) =>
  sqlInClauseTool.run(input, { ...getDefaultOptions(sqlInClauseTool), ...opts }) as {
    output: string;
    error?: string;
    info?: string;
  };

describe('sql-in-clause', () => {
  it('builds an IN clause with auto quoting and de-duplication', () => {
    const r = run("alice, bob\n42\nalice\nO'Reilly", { column: 'user_id' });
    expect(r.output).toBe("user_id IN ('alice', 'bob', 42, 'O''Reilly')");
    expect(r.info).toContain('1 duplicate removed');
  });

  it('keeps leading zeros as text in auto mode', () => {
    expect(run('007\n7').output).toBe("IN ('007', 7)");
  });

  it.each([
    ['single', 'comma', 'none', "'a','b'"],
    ['single', 'comma-space', 'none', "'a', 'b'"],
    ['double', 'comma', 'none', '"a","b"'],
    ['none', 'comma', 'none', 'a,b'],
    ['none', 'newline', 'none', 'a\nb'],
    ['single', 'newline-comma', 'none', "'a',\n'b'"],
    ['single', 'leading-comma', 'none', "'a'\n, 'b'"],
    ['bracket', 'comma-space', 'none', '[a], [b]'],
    ['backtick', 'comma-space', 'none', '`a`, `b`'],
    ['nstring', 'comma-space', 'none', "N'a', N'b'"],
    ['single', 'comma-space', 'any-array', "= ANY(ARRAY['a', 'b'])"],
    ['single', 'comma-space', 'values', "VALUES ('a'), ('b')"],
    ['double', 'comma', 'json', '["a","b"]'],
  ])('quote=%s separator=%s wrap=%s', (quote, separator, wrap, expected) => {
    expect(run('a\nb', { quote, separator, wrap }).output).toBe(expected);
  });

  it('strips existing quotes so quoted input can be re-quoted', () => {
    expect(run("'alice','bob'", { quote: 'double', separator: 'comma', wrap: 'none' }).output).toBe('"alice","bob"');
    expect(run('"x", "y"', { quote: 'none', separator: 'newline', wrap: 'none' }).output).toBe('x\ny');
  });

  it('keeps commas that are inside quotes', () => {
    expect(run('"Smith, John", "Doe, Jane"', { quote: 'single', wrap: 'none' }).output).toBe(
      "'Smith, John', 'Doe, Jane'",
    );
  });

  it('indents one-per-line IN lists', () => {
    expect(run('1\n2', { separator: 'newline-comma' }).output).toBe('IN (\n  1,\n  2\n)');
  });

  it('splits into batches joined with OR', () => {
    expect(run('1\n2\n3', { batchSize: 2, column: 'id' }).output).toBe('(id IN (1, 2)\n   OR id IN (3))');
  });

  it('builds UNION ALL rows and handles NULL', () => {
    expect(run('a\nnull', { wrap: 'union', nullKeyword: true }).output).toBe(
      "SELECT 'a' AS value\nUNION ALL SELECT NULL",
    );
  });

  it('escapes with backslashes when asked', () => {
    expect(run("O'Reilly", { quote: 'single', escape: 'backslash', wrap: 'none' }).output).toBe(String.raw`'O\'Reilly'`);
  });

  it('reports an error when only separators are given', () => {
    const r = run(',,,');
    expect(r.output).toBe('');
    expect(r.error).toContain('No values');
  });
});
