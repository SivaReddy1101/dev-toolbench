import type { TextToolDefinition, ToolOptionValues } from '../types';
import { cleanValues, joinItems, splitValues, unescapeSeparator, type SplitMode } from '../../utils/list-format';

const textDelimiterTool: TextToolDefinition = {
  id: 'text-delimiter',
  name: 'Line Wrapper (Quotes & Commas)',
  category: 'Text Editing',
  description:
    'Wrap each item with any prefix and suffix (quotes, brackets, tags) and join with any separator. Accepts lines, commas or tabs.',
  keywords: ['Wrap Each Line (Quotes, Prefix, Suffix)', 'text delimiter / wrapper', 'wrap', 'quote', 'prefix', 'suffix', 'delimiter', 'join', 'sql', 'in', 'comma', 'unquote', 'csv'],
  kind: 'text',
  inputPlaceholder: 'Paste lines (or a comma-separated list) to wrap and join...',
  outputPlaceholder: 'Wrapped output will appear here...',
  presets: [
    { label: "'a', 'b'", values: { prefix: "'", suffix: "'", separator: ', ' } },
    { label: "'a','b'", values: { prefix: "'", suffix: "'", separator: ',' } },
    { label: '"a", "b"', values: { prefix: '"', suffix: '"', separator: ', ' } },
    { label: '"a","b"', values: { prefix: '"', suffix: '"', separator: ',' } },
    { label: 'a, b', values: { prefix: '', suffix: '', separator: ', ' } },
    { label: 'a,b', values: { prefix: '', suffix: '', separator: ',' } },
    { label: 'a⏎b', values: { prefix: '', suffix: '', separator: '\\n' } },
    { label: "'a',⏎'b'", values: { prefix: "'", suffix: "'", separator: ',\\n' } },
    { label: '(a) (b)', values: { prefix: '(', suffix: ')', separator: ', ' } },
    { label: '<li>a</li>', values: { prefix: '<li>', suffix: '</li>', separator: '\\n' } },
    { label: '- a (Markdown)', values: { prefix: '- ', suffix: '', separator: '\\n' } },
    { label: 'a|b', values: { prefix: '', suffix: '', separator: '|' } },
  ],
  options: [
    {
      id: 'inputSplit',
      label: 'Split input on',
      type: 'select',
      defaultValue: 'newline',
      choices: [
        { value: 'newline', label: 'New lines' },
        { value: 'auto', label: 'Lines, commas, tabs, ;' },
        { value: 'comma', label: 'Commas' },
        { value: 'tab', label: 'Tabs' },
        { value: 'semicolon', label: 'Semicolons' },
        { value: 'pipe', label: 'Pipes' },
        { value: 'whitespace', label: 'Any whitespace' },
      ],
    },
    { id: 'prefix', label: 'Prefix', type: 'text', defaultValue: "'", placeholder: "'" },
    { id: 'suffix', label: 'Suffix', type: 'text', defaultValue: "'", placeholder: "'" },
    { id: 'separator', label: 'Separator (\\n, \\t ok)', type: 'text', defaultValue: ', ', placeholder: ', ' },
    { id: 'perLine', label: 'Items per line (0 = all)', type: 'number', defaultValue: 0, min: 0, max: 1000 },
    { id: 'stripQuotes', label: 'Remove existing quotes', type: 'boolean', defaultValue: true },
    { id: 'trim', label: 'Trim spaces', type: 'boolean', defaultValue: true },
    { id: 'ignoreEmpty', label: 'Ignore empty lines', type: 'boolean', defaultValue: true },
    { id: 'deduplicate', label: 'Remove duplicates', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const prefix = unescapeSeparator(typeof options.prefix === 'string' ? options.prefix : '');
    const suffix = unescapeSeparator(typeof options.suffix === 'string' ? options.suffix : '');
    const separator = unescapeSeparator(typeof options.separator === 'string' ? options.separator : ', ');
    const split = (typeof options.inputSplit === 'string' ? options.inputSplit : 'newline') as SplitMode;
    const perLine = Math.max(0, Math.trunc(Number(options.perLine) || 0));

    const { values } = cleanValues(splitValues(input, split), {
      trim: options.trim !== false,
      stripQuotes: options.stripQuotes !== false,
      dedupe: Boolean(options.deduplicate),
      caseMode: 'keep',
      sort: 'none',
      keepEmpty: options.ignoreEmpty === false,
    });

    const output = joinItems(
      values.map((v) => `${prefix}${v}${suffix}`),
      separator,
      perLine,
    );
    return {
      output,
      info: `Wrapped ${values.length} item${values.length === 1 ? '' : 's'}`,
    };
  },
};

export default textDelimiterTool;
