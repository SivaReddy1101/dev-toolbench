import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapePhpString(str: string): string {
  return `'${str.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function toPhpValue(
  value: unknown,
  depth: number,
  indentUnit: string,
  shortSyntax: boolean,
): string {
  if (value === null) {
    return 'null';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : 'null';
  }
  if (typeof value === 'string') {
    return escapePhpString(value);
  }

  const open = shortSyntax ? '[' : 'array(';
  const close = shortSyntax ? ']' : ')';
  const pad = indentUnit.repeat(depth);
  const childPad = indentUnit.repeat(depth + 1);

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return `${open}${close}`;
    }
    const items = value.map(
      (item) => `${childPad}${toPhpValue(item, depth + 1, indentUnit, shortSyntax)}`,
    );
    return `${open}\n${items.join(',\n')}\n${pad}${close}`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) {
      return `${open}${close}`;
    }
    const items = entries.map(
      ([k, v]) =>
        `${childPad}${escapePhpString(k)} => ${toPhpValue(v, depth + 1, indentUnit, shortSyntax)}`,
    );
    return `${open}\n${items.join(',\n')}\n${pad}${close}`;
  }

  return 'null';
}

const jsonToPhpTool: TextToolDefinition = {
  id: 'json-to-php',
  name: 'JSON to PHP Array Converter',
  category: 'JSON Tools',
  description: 'Convert JSON objects and arrays into PHP array syntax.',
  keywords: ['JSON → PHP Array', 'json to php array', 'json', 'php', 'array', 'convert', 'associative'],
  kind: 'text',
  inputPlaceholder: 'Paste JSON here, e.g. {"name":"Alice","roles":["admin","dev"]}',
  outputPlaceholder: 'PHP array syntax will appear here...',
  options: [
    {
      id: 'syntax',
      label: 'Array syntax',
      type: 'select',
      defaultValue: 'short',
      choices: [
        { value: 'short', label: 'Short ([ ... ])' },
        { value: 'long', label: 'Classic (array( ... ))' },
      ],
    },
    {
      id: 'indent',
      label: 'Indent',
      type: 'select',
      defaultValue: '4',
      choices: [
        { value: '2', label: '2 spaces' },
        { value: '4', label: '4 spaces' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return {
        output: '',
        error: `Could not parse JSON: ${detail}`,
      };
    }

    const shortSyntax = options.syntax !== 'long';
    const indentUnit = options.indent === '2' ? '  ' : '    ';
    const output = `${toPhpValue(parsed, 0, indentUnit, shortSyntax)};`;

    return {
      output,
      info: `Converted to PHP (${shortSyntax ? 'short' : 'classic'} syntax)`,
    };
  },
};

export default jsonToPhpTool;
