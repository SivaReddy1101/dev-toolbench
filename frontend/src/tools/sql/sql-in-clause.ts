import type { TextToolDefinition, ToolOptionValues } from '../types';
import {
  SEPARATORS,
  chunk,
  cleanValues,
  joinItems,
  quoteValue,
  splitValues,
  unescapeSeparator,
  type CaseMode,
  type EscapeStyle,
  type QuoteStyle,
  type SortMode,
  type SplitMode,
} from '../../utils/list-format';

type WrapMode =
  | 'none'
  | 'in'
  | 'not-in'
  | 'parens'
  | 'any-array'
  | 'array'
  | 'values'
  | 'union'
  | 'json'
  | 'braces'
  | 'tuple-rows';

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback;
}

/** Puts a body in brackets; a body containing line breaks is indented on its own lines. */
function enclose(open: string, body: string, close: string): string {
  if (!body.includes('\n')) return `${open}${body}${close}`;
  return `${open}\n  ${body.replace(/\n/g, '\n  ')}\n${close}`;
}

export function formatList(input: string, options: ToolOptionValues) {
  const split = str(options.inputSplit, 'auto') as SplitMode;
  const raw = splitValues(input, split, str(options.customSplit, ''));
  const nullKeyword = Boolean(options.nullKeyword);
  const { values, duplicates, empties } = cleanValues(raw, {
    trim: options.trim !== false,
    stripQuotes: options.stripQuotes !== false,
    dedupe: Boolean(options.deduplicate),
    caseMode: str(options.caseMode, 'keep') as CaseMode,
    sort: str(options.sort, 'none') as SortMode,
  });

  const quote = str(options.quote, 'auto') as QuoteStyle;
  const escape = str(options.escape, 'double') as EscapeStyle;
  const wrap = str(options.wrap, 'in') as WrapMode;
  const sepKey = str(options.separator, 'comma-space');
  const separator =
    sepKey === 'custom' ? unescapeSeparator(str(options.customSeparator, ', ')) : (SEPARATORS[sepKey]?.value ?? ', ');
  const perLine = Math.max(0, Math.trunc(Number(options.perLine) || 0));
  const batch = Math.max(0, Math.trunc(Number(options.batchSize) || 0));
  const column = str(options.column, '').trim();

  const items = values.map((v) => {
    if (nullKeyword && /^(null)?$/i.test(v)) return 'NULL';
    return quoteValue(v, quote, escape);
  });

  const build = (part: string[]): string => {
    switch (wrap) {
      case 'in':
      case 'not-in': {
        const op = wrap === 'in' ? 'IN' : 'NOT IN';
        const body = enclose('(', joinItems(part, separator, perLine), ')');
        return column ? `${column} ${op} ${body}` : `${op} ${body}`;
      }
      case 'parens':
        return enclose('(', joinItems(part, separator, perLine), ')');
      case 'any-array': {
        const body = enclose('ARRAY[', joinItems(part, separator, perLine), ']');
        return `${column ? column + ' ' : ''}= ANY(${body})`;
      }
      case 'array':
        return enclose('ARRAY[', joinItems(part, separator, perLine), ']');
      case 'values':
        return `VALUES ${joinItems(part.map((p) => `(${p})`), separator, perLine)}`;
      case 'tuple-rows':
        return joinItems(part.map((p) => `(${p})`), separator, perLine);
      case 'union': {
        const alias = column || 'value';
        return part.map((p, i) => (i === 0 ? `SELECT ${p} AS ${alias}` : `SELECT ${p}`)).join('\nUNION ALL ');
      }
      case 'json':
        return enclose('[', joinItems(part, separator, perLine), ']');
      case 'braces':
        return enclose('{', joinItems(part, separator, perLine), '}');
      case 'none':
      default:
        return joinItems(part, separator, perLine);
    }
  };

  const parts = chunk(items, batch);
  let output: string;
  if (parts.length === 1) {
    output = build(parts[0]);
  } else if (wrap === 'in' || wrap === 'not-in') {
    const joiner = wrap === 'in' ? '\n   OR ' : '\n  AND ';
    output = `(${parts.map(build).join(joiner)})`;
  } else {
    output = parts.map(build).join('\n\n');
  }

  const notes: string[] = [`${values.length} value${values.length === 1 ? '' : 's'}`];
  if (duplicates) notes.push(`${duplicates} duplicate${duplicates === 1 ? '' : 's'} removed`);
  if (empties) notes.push(`${empties} empty skipped`);
  if (parts.length > 1) notes.push(`${parts.length} batches`);
  if (values.length > 1000 && batch === 0 && (wrap === 'in' || wrap === 'not-in')) {
    notes.push('Oracle allows at most 1000 items per IN list: set Batch size to 1000');
  }
  return { output, info: notes.join(' · '), count: values.length };
}

const sqlInClauseTool: TextToolDefinition = {
  id: 'sql-in-clause',
  name: 'SQL IN List Generator',
  category: 'SQL',
  description:
    "Turn any list (one per line, comma-separated, already quoted…) into 'a','b' / \"a\",\"b\" / a,b / IN (...) / ANY(ARRAY[...]) / VALUES and more.",
  keywords: ['List → SQL IN / \'a\',\'b\' / "a","b"', 'sql in clause & list formatter', 
    'sql', 'in', 'not in', 'list', 'values', 'quote', 'quotes', 'comma', 'comma separated', 'csv',
    'filter', 'where', 'single quote', 'double quote', 'unquote', 'delimiter', 'oracle', 'any', 'array',
  ],
  kind: 'text',
  inputLabel: 'Values',
  outputLabel: 'Formatted list',
  inputPlaceholder:
    "Paste values in any shape, e.g.\nalice\nbob\n42\n\nor:  alice, bob, 42\nor:  'alice','bob','42'\nor:  \"alice\" \"bob\"",
  outputPlaceholder: "IN ('alice', 'bob', 42)",
  presets: [
    { label: "'a', 'b'", description: 'Single quotes, comma and space', values: { quote: 'single', separator: 'comma-space', wrap: 'none' } },
    { label: "'a','b'", description: 'Single quotes, comma only', values: { quote: 'single', separator: 'comma', wrap: 'none' } },
    { label: '"a", "b"', description: 'Double quotes, comma and space', values: { quote: 'double', separator: 'comma-space', wrap: 'none' } },
    { label: '"a","b"', description: 'Double quotes, comma only', values: { quote: 'double', separator: 'comma', wrap: 'none' } },
    { label: 'a, b', description: 'No quotes, comma and space', values: { quote: 'none', separator: 'comma-space', wrap: 'none' } },
    { label: 'a,b', description: 'No quotes, comma only', values: { quote: 'none', separator: 'comma', wrap: 'none' } },
    { label: 'a⏎b', description: 'One value per line, quotes removed', values: { quote: 'none', separator: 'newline', wrap: 'none' } },
    { label: "'a',⏎'b'", description: 'One quoted value per line with trailing comma', values: { quote: 'single', separator: 'newline-comma', wrap: 'none' } },
    { label: "IN ('a', 'b')", description: 'IN clause, numbers left unquoted', values: { quote: 'auto', separator: 'comma-space', wrap: 'in' } },
    { label: "IN ('1', '2')", description: 'IN clause, every value quoted', values: { quote: 'single', separator: 'comma-space', wrap: 'in' } },
    { label: 'NOT IN (...)', values: { quote: 'auto', separator: 'comma-space', wrap: 'not-in' } },
    { label: "('a',⏎ 'b')", description: 'IN list, one value per line', values: { quote: 'auto', separator: 'newline-comma', wrap: 'in' } },
    { label: "= ANY(ARRAY['a'])", description: 'PostgreSQL array form', values: { quote: 'auto', separator: 'comma-space', wrap: 'any-array' } },
    { label: "VALUES ('a'), ('b')", values: { quote: 'auto', separator: 'comma-space', wrap: 'values' } },
    { label: "SELECT 'a' UNION ALL…", description: 'Rows from UNION ALL SELECT', values: { quote: 'auto', wrap: 'union' } },
    { label: '["a","b"]', description: 'JSON array', values: { quote: 'double', escape: 'backslash', separator: 'comma', wrap: 'json' } },
    { label: '[a], [b]', description: 'SQL Server identifiers', values: { quote: 'bracket', separator: 'comma-space', wrap: 'none' } },
    { label: '`a`, `b`', description: 'MySQL identifiers', values: { quote: 'backtick', separator: 'comma-space', wrap: 'none' } },
    { label: "N'a', N'b'", description: 'SQL Server Unicode strings', values: { quote: 'nstring', separator: 'comma-space', wrap: 'none' } },
    { label: 'Oracle 1000 batches', description: 'Split into IN lists of 1000 joined with OR', values: { wrap: 'in', batchSize: 1000 } },
  ],
  options: [
    {
      id: 'inputSplit',
      label: 'Split input on',
      type: 'select',
      defaultValue: 'auto',
      group: 'Input',
      description: 'Auto splits on new lines, commas, tabs and semicolons. Quoted values keep their commas.',
      choices: [
        { value: 'auto', label: 'Auto (lines , tab ;)' },
        { value: 'newline', label: 'New lines only' },
        { value: 'comma', label: 'Commas' },
        { value: 'tab', label: 'Tabs (Excel column)' },
        { value: 'semicolon', label: 'Semicolons' },
        { value: 'pipe', label: 'Pipes |' },
        { value: 'whitespace', label: 'Any whitespace' },
        { value: 'custom', label: 'Custom…' },
      ],
    },
    { id: 'customSplit', label: 'Custom split', type: 'text', defaultValue: '', placeholder: 'e.g. || or \\t', group: 'Input' },
    { id: 'stripQuotes', label: 'Remove existing quotes', type: 'boolean', defaultValue: true, group: 'Input', description: "'a' → a, \"a\" → a, [a] → a" },
    { id: 'trim', label: 'Trim spaces', type: 'boolean', defaultValue: true, group: 'Input' },
    { id: 'deduplicate', label: 'Remove duplicates', type: 'boolean', defaultValue: true, group: 'Input' },
    {
      id: 'sort',
      label: 'Sort',
      type: 'select',
      defaultValue: 'none',
      group: 'Input',
      choices: [
        { value: 'none', label: 'Keep order' },
        { value: 'asc', label: 'A → Z' },
        { value: 'desc', label: 'Z → A' },
        { value: 'numeric', label: '1 → 9' },
        { value: 'numeric-desc', label: '9 → 1' },
      ],
    },
    {
      id: 'caseMode',
      label: 'Case',
      type: 'select',
      defaultValue: 'keep',
      group: 'Input',
      choices: [
        { value: 'keep', label: 'As typed' },
        { value: 'upper', label: 'UPPER' },
        { value: 'lower', label: 'lower' },
      ],
    },
    {
      id: 'quote',
      label: 'Quote each value',
      type: 'select',
      defaultValue: 'auto',
      group: 'Output',
      choices: [
        { value: 'auto', label: "Auto: 'text', 42" },
        { value: 'single', label: "Single: 'a'" },
        { value: 'double', label: 'Double: "a"' },
        { value: 'none', label: 'None: a' },
        { value: 'backtick', label: 'Backtick: `a`' },
        { value: 'bracket', label: 'Brackets: [a]' },
        { value: 'nstring', label: "Unicode: N'a'" },
      ],
    },
    {
      id: 'separator',
      label: 'Separator',
      type: 'select',
      defaultValue: 'comma-space',
      group: 'Output',
      choices: Object.entries(SEPARATORS).map(([value, s]) => ({ value, label: s.label })),
    },
    { id: 'customSeparator', label: 'Custom separator', type: 'text', defaultValue: ', ', placeholder: '\\n for new line', group: 'Output' },
    {
      id: 'wrap',
      label: 'Wrap as',
      type: 'select',
      defaultValue: 'in',
      group: 'Output',
      choices: [
        { value: 'none', label: 'Nothing (just the list)' },
        { value: 'in', label: 'IN (...)' },
        { value: 'not-in', label: 'NOT IN (...)' },
        { value: 'parens', label: '( ... )' },
        { value: 'any-array', label: '= ANY(ARRAY[...])' },
        { value: 'array', label: 'ARRAY[...]' },
        { value: 'values', label: 'VALUES (a), (b)' },
        { value: 'tuple-rows', label: '(a), (b)' },
        { value: 'union', label: 'SELECT … UNION ALL' },
        { value: 'json', label: 'JSON [ ... ]' },
        { value: 'braces', label: '{ ... }' },
      ],
    },
    {
      id: 'escape',
      label: 'Escape quotes inside',
      type: 'select',
      defaultValue: 'double',
      group: 'Output',
      choices: [
        { value: 'double', label: "Double them: O''Reilly" },
        { value: 'backslash', label: "Backslash: O\\'Reilly" },
        { value: 'none', label: 'Leave as is' },
      ],
    },
    { id: 'column', label: 'Column name', type: 'text', defaultValue: '', placeholder: 'e.g. user_id', group: 'Output' },
    { id: 'perLine', label: 'Values per line (0 = all)', type: 'number', defaultValue: 0, min: 0, max: 1000, group: 'Output' },
    { id: 'batchSize', label: 'Batch size (0 = off)', type: 'number', defaultValue: 0, min: 0, max: 100000, group: 'Output', description: 'Oracle accepts at most 1000 values in one IN list.' },
    { id: 'nullKeyword', label: 'Write NULL/empty as NULL', type: 'boolean', defaultValue: false, group: 'Output' },
  ],
  examples: [
    { label: 'One per line', input: 'alice\nbob\n42\nO\'Reilly\nalice' },
    { label: 'Comma separated', input: 'alice, bob, 42, carol' },
    { label: 'Already quoted', input: "'alice','bob','42'" },
    { label: 'Double quoted', input: '"alice", "bob", "Smith, John"' },
    { label: 'Excel column', input: 'ID\n1001\n1002\n1003\n00123' },
  ],
  reference: [
    {
      title: 'What each quote style is for',
      columns: ['Output', 'Use it for'],
      rows: [
        ["'a', 'b'", 'Text values in almost every SQL database'],
        ['"a", "b"', 'JSON, CSV, Python/JS lists; identifiers in PostgreSQL/Oracle'],
        ['a, b', 'Numbers, or a plain comma-separated list'],
        ['[a], [b]', 'SQL Server column/table names'],
        ['`a`, `b`', 'MySQL / MariaDB column/table names'],
        ["N'a'", 'SQL Server NVARCHAR (Unicode) text'],
        ["Auto", "Numbers bare, text quoted. 007 stays '007' so leading zeros survive"],
      ],
    },
    {
      title: 'Database limits and tips',
      columns: ['Database', 'Note'],
      rows: [
        ['Oracle', 'Max 1000 values per IN list: set Batch size 1000 to OR them together'],
        ['SQL Server', '~2100 parameters per query; for huge lists prefer VALUES or a temp table'],
        ['PostgreSQL', '= ANY(ARRAY[...]) works well with one bound array parameter'],
        ['Any', "A quote inside a value is doubled: O'Reilly → 'O''Reilly'"],
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) {
      return { output: '' };
    }
    const { output, info, count } = formatList(input, options);
    if (count === 0) {
      return { output: '', error: 'No values found in input.' };
    }
    return { output, info };
  },
};

export default sqlInClauseTool;
