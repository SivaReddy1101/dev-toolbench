/**
 * Regression sweep over every text tool:
 *  - awkward inputs (single symbols, half-typed values, junk, huge, unicode) must never throw and
 *    never surface raw JavaScript errors ("Cannot read properties of undefined", "x is not a function"…);
 *  - every built-in example must run without an error;
 *  - every value of every select option must run without throwing.
 */
import { describe, expect, it } from 'vitest';
import { FULL_TOOLS as ALL_TOOLS } from './all-tools';
import { getDefaultOptions, type TextToolDefinition, type ToolOptionValues } from './types';

const AWKWARD = [
  '',
  ' ',
  '+',
  '-',
  '|',
  '{',
  '}',
  '[',
  '<',
  '<a',
  '"',
  "'",
  '\\',
  '#',
  '*',
  '0',
  '-1',
  '1e999',
  'NaN',
  'abc',
  '10g',
  '{"a":',
  '<root><a>',
  'a,b\n1',
  '\n\n\n',
  '\t',
  '😀 ünïcödé 中文',
  '%%%',
  '=',
  ':',
  '/',
  '0x',
  '::',
  '1.2.3.4.5',
  'x'.repeat(5000),
];

/** Messages that mean our code crashed rather than explaining the user's mistake. */
const CRASH = /(cannot read propert|is not a function|is not defined|undefined is not|null is not|of undefined|of null|is not iterable|Maximum call stack|toFixed|Invalid array length|reduce of empty array)/i;

const textTools = ALL_TOOLS.filter((t): t is TextToolDefinition => t.kind === 'text');

async function runSafely(tool: TextToolDefinition, input: string, options: ToolOptionValues): Promise<string | null> {
  try {
    const result = await Promise.race([
      Promise.resolve(tool.run(input, options)),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT after 3s')), 3000)),
    ]);
    if (typeof result?.output !== 'string') return `returned no output string`;
    if (result.error && CRASH.test(result.error)) return `raw crash message: ${result.error}`;
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return `threw: ${msg.slice(0, 160)}`;
  }
}

describe('regression: every text tool', () => {
  it('finds tools', () => {
    expect(textTools.length).toBeGreaterThan(150);
  });

  it('survives awkward inputs', async () => {
    const failures: string[] = [];
    for (const tool of textTools) {
      const options = getDefaultOptions(tool);
      for (const input of AWKWARD) {
        const problem = await runSafely(tool, input, options);
        if (problem) failures.push(`${tool.id} ← ${JSON.stringify(input.slice(0, 20))}: ${problem}`);
      }
    }
    expect(failures).toEqual([]);
  }, 120_000);

  it('runs every built-in example without an error', async () => {
    const failures: string[] = [];
    for (const tool of textTools) {
      for (const ex of tool.examples ?? []) {
        const options = { ...getDefaultOptions(tool), ...(ex.options ?? {}) };
        try {
          const r = await tool.run(ex.input, options);
          if (r.error) failures.push(`${tool.id} example "${ex.label}": ${r.error}`);
        } catch (err) {
          failures.push(`${tool.id} example "${ex.label}" threw: ${err instanceof Error ? err.message : err}`);
        }
      }
    }
    expect(failures).toEqual([]);
  }, 120_000);

  it('runs every select-option value without throwing', async () => {
    const failures: string[] = [];
    for (const tool of textTools) {
      const base = getDefaultOptions(tool);
      const input = tool.examples?.[0]?.input ?? tool.inputPlaceholder ?? 'hello world';
      for (const opt of tool.options) {
        if (opt.type !== 'select') continue;
        for (const choice of opt.choices ?? []) {
          const problem = await runSafely(tool, input, { ...base, [opt.id]: choice.value });
          if (problem) failures.push(`${tool.id} ${opt.id}=${choice.value}: ${problem}`);
        }
      }
    }
    expect(failures).toEqual([]);
  }, 120_000);
});
