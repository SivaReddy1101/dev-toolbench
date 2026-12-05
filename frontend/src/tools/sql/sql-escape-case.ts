import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapeSqlLiteral(text: string, wrapQuotes: boolean): string {
  const escaped = text.replace(/'/g, "''");
  return wrapQuotes ? `'${escaped}'` : escaped;
}

function unescapeSqlLiteral(text: string): string {
  const trimmed = text.trim();
  const unwrapped =
    trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")
      ? trimmed.slice(1, -1)
      : trimmed;
  return unwrapped.replace(/''/g, "'").replace(/\\'/g, "'");
}

function toSnakeCase(text: string): string {
  return text
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
}

function toCamelCase(text: string): string {
  const normalized = text
    .trim()
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_');
  const parts = normalized.split('_').filter(Boolean);
  if (parts.length === 0) return '';
  return parts
    .map((part, idx) => {
      const lower = part.toLowerCase();
      if (idx === 0) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

const sqlEscapeCaseTool: TextToolDefinition = {
  id: 'sql-escape-case',
  name: 'SQL String Escaper & Name Case',
  category: 'SQL',
  description:
    'Escape or unescape SQL string literals, or convert SQL identifiers between snake_case and camelCase.',
  keywords: ['Escape SQL Text & Change Name Case', 'sql escape & identifier case', 'sql', 'escape', 'unescape', 'quote', 'snake_case', 'camelCase', 'case'],
  kind: 'text',
  inputLabel: 'Input Text / Identifiers',
  outputLabel: 'Result',
  inputPlaceholder: "O'Reilly\nuserFirstName",
  outputPlaceholder: "'O''Reilly'\nuser_first_name",
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'escape',
      choices: [
        { value: 'escape', label: 'Escape SQL string literal' },
        { value: 'unescape', label: 'Unescape SQL string literal' },
        { value: 'to-snake', label: 'Identifier: camelCase -> snake_case' },
        { value: 'to-camel', label: 'Identifier: snake_case -> camelCase' },
      ],
    },
    {
      id: 'wrapQuotes',
      label: 'Wrap escaped string in single quotes',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'perLine',
      label: 'Process each line separately',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode =
      options.mode === 'unescape' ||
      options.mode === 'to-snake' ||
      options.mode === 'to-camel'
        ? options.mode
        : 'escape';
    const wrapQuotes = Boolean(options.wrapQuotes);
    const perLine = Boolean(options.perLine);

    const transform = (item: string): string => {
      switch (mode) {
        case 'escape':
          return escapeSqlLiteral(item, wrapQuotes);
        case 'unescape':
          return unescapeSqlLiteral(item);
        case 'to-snake':
          return toSnakeCase(item);
        case 'to-camel':
          return toCamelCase(item);
      }
    };

    if (!perLine) {
      return { output: transform(input) };
    }

    const lines = input.split(/\r?\n/);
    const outLines = lines.map((line) => (line === '' ? '' : transform(line)));
    return {
      output: outLines.join('\n'),
      info: `Processed ${lines.length} line${lines.length === 1 ? '' : 's'}`,
    };
  },
};

export default sqlEscapeCaseTool;
