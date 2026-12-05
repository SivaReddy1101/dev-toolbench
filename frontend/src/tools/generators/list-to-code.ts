import type { TextToolDefinition, ToolOptionValues } from '../types';

type TargetFormat = 'js' | 'ts' | 'python' | 'json' | 'sql' | 'go';

function escapeSingleQuote(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function escapeDoubleQuote(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function escapeSqlQuote(s: string): string {
  return s.replace(/'/g, "''");
}

function formatLiteral(item: string, format: TargetFormat, detectNumbers: boolean): string {
  if (detectNumbers && /^-?\d+(\.\d+)?$/.test(item)) {
    return item;
  }

  switch (format) {
    case 'json':
    case 'go':
      return `"${escapeDoubleQuote(item)}"`;
    case 'sql':
      return `'${escapeSqlQuote(item)}'`;
    case 'js':
    case 'ts':
    case 'python':
    default:
      return `'${escapeSingleQuote(item)}'`;
  }
}

const listToCodeTool: TextToolDefinition = {
  id: 'list-to-code',
  name: 'List to Code Array',
  category: 'Code Generation',
  description: 'Convert a newline-separated list into a JS/TS array, Python list, JSON array, SQL IN clause, or Go slice.',
  keywords: ['List → Code Array (JS, Python, Go…)', 'list to code array', 'list', 'array', 'code', 'sql', 'in', 'python', 'javascript', 'typescript', 'go', 'json'],
  kind: 'text',
  inputPlaceholder: 'Enter one item per line...',
  outputPlaceholder: 'Formatted code literal will appear here...',
  options: [
    {
      id: 'format',
      label: 'Target format',
      type: 'select',
      defaultValue: 'js',
      choices: [
        { value: 'js', label: 'JavaScript array' },
        { value: 'ts', label: 'TypeScript const array' },
        { value: 'python', label: 'Python list' },
        { value: 'json', label: 'JSON array' },
        { value: 'sql', label: 'SQL IN (...)' },
        { value: 'go', label: 'Go string slice' },
      ],
    },
    {
      id: 'trimLines',
      label: 'Trim whitespace',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'ignoreEmpty',
      label: 'Ignore empty lines',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'detectNumbers',
      label: 'Keep numeric values unquoted',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'multiline',
      label: 'Multiline output',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      if (!input.trim()) {
        return { output: '' };
      }

      const trimLines = options.trimLines !== false;
      const ignoreEmpty = options.ignoreEmpty !== false;
      const detectNumbers = Boolean(options.detectNumbers);
      const multiline = Boolean(options.multiline);
      const rawFormat = String(options.format ?? 'js');
      const format: TargetFormat =
        rawFormat === 'ts' ||
        rawFormat === 'python' ||
        rawFormat === 'json' ||
        rawFormat === 'sql' ||
        rawFormat === 'go'
          ? rawFormat
          : 'js';

      let items = input.split(/\r?\n/);
      if (trimLines) {
        items = items.map((line) => line.trim());
      }
      if (ignoreEmpty) {
        items = items.filter((line) => line.length > 0);
      }

      if (items.length === 0) {
        return { output: '' };
      }

      const literals = items.map((item) => formatLiteral(item, format, detectNumbers));
      const joined = multiline
        ? `\n  ${literals.join(',\n  ')}\n`
        : literals.join(', ');

      let output: string;
      switch (format) {
        case 'js':
          output = `const items = [${joined}];`;
          break;
        case 'ts':
          output = `const items = [${joined}] as const;`;
          break;
        case 'python':
          output = `items = [${joined}]`;
          break;
        case 'json':
          output = `[${multiline ? `\n  ${literals.join(',\n  ')}\n` : literals.join(', ')}]`;
          break;
        case 'sql':
          output = `IN (${joined})`;
          break;
        case 'go': {
          const allNumbers = detectNumbers && items.every((i) => /^-?\d+(\.\d+)?$/.test(i));
          const goType = allNumbers ? '[]float64' : '[]string';
          output = `items := ${goType}{${joined}}`;
          break;
        }
      }

      return {
        output,
        info: `${items.length} item${items.length === 1 ? '' : 's'} (${format.toUpperCase()})`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert list to code.',
      };
    }
  },
};

export default listToCodeTool;
