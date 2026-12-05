import type { TextToolDefinition, ToolOptionValues } from '../types';

function stringifyCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

function escapeCsvCell(text: string, delimiter: string): string {
  if (
    text.includes(delimiter) ||
    text.includes('"') ||
    text.includes('\n') ||
    text.includes('\r')
  ) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function escapeMarkdownCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

const jsonArrayToCsvTool: TextToolDefinition = {
  id: 'json-array-to-csv',
  name: 'JSON Array to CSV or Markdown Table',
  category: 'JSON Tools',
  description: 'Convert a JSON array of objects into a CSV file or Markdown table.',
  keywords: ['JSON Array → CSV / Markdown Table', 'json array to csv / markdown', 'json', 'csv', 'markdown', 'table', 'array', 'export', 'convert'],
  kind: 'text',
  inputPlaceholder: 'Paste a JSON array of objects, e.g. [{"id":1,"name":"Alice"},{"id":2,"name":"Bob"}]',
  outputPlaceholder: 'CSV or Markdown table will appear here...',
  options: [
    {
      id: 'format',
      label: 'Output format',
      type: 'select',
      defaultValue: 'csv',
      choices: [
        { value: 'csv', label: 'CSV' },
        { value: 'markdown', label: 'Markdown table' },
      ],
    },
    {
      id: 'delimiter',
      label: 'CSV delimiter',
      type: 'select',
      defaultValue: ',',
      choices: [
        { value: ',', label: 'Comma (,)' },
        { value: ';', label: 'Semicolon (;)' },
        { value: '\t', label: 'Tab' },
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

    if (!Array.isArray(parsed)) {
      return {
        output: '',
        error: 'Input JSON must be an array of objects.',
      };
    }

    if (parsed.length === 0) {
      return {
        output: '',
        info: 'Empty array (0 rows)',
      };
    }

    const rows: Record<string, unknown>[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      if (item === null || typeof item !== 'object' || Array.isArray(item)) {
        return {
          output: '',
          error: `Item at index ${i} must be a JSON object.`,
        };
      }
      rows.push(item as Record<string, unknown>);
    }

    const headers: string[] = [];
    const headerSet = new Set<string>();
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        if (!headerSet.has(key)) {
          headerSet.add(key);
          headers.push(key);
        }
      }
    }

    if (headers.length === 0) {
      return {
        output: '',
        error: 'Objects in the array have no properties to export.',
      };
    }

    const format = options.format === 'markdown' ? 'markdown' : 'csv';

    if (format === 'markdown') {
      const headerLine = `| ${headers.map(escapeMarkdownCell).join(' | ')} |`;
      const separatorLine = `| ${headers.map(() => '---').join(' | ')} |`;
      const bodyLines = rows.map((row) => {
        const cells = headers.map((h) => escapeMarkdownCell(stringifyCell(row[h])));
        return `| ${cells.join(' | ')} |`;
      });
      const output = [headerLine, separatorLine, ...bodyLines].join('\n');
      return {
        output,
        info: `Markdown table (${rows.length} rows, ${headers.length} columns)`,
      };
    }

    const delimiter =
      options.delimiter === ';' || options.delimiter === '\t'
        ? options.delimiter
        : ',';

    const headerLine = headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter);
    const dataLines = rows.map((row) =>
      headers
        .map((h) => escapeCsvCell(stringifyCell(row[h]), delimiter))
        .join(delimiter),
    );

    return {
      output: [headerLine, ...dataLines].join('\n'),
      info: `CSV (${rows.length} rows, ${headers.length} columns)`,
    };
  },
};

export default jsonArrayToCsvTool;
