import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapeCsvCell(value: unknown, delimiter: string): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsv(input: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
      continue;
    }

    if (ch === '"' && cell.length === 0) {
      inQuotes = true;
      i += 1;
      continue;
    }

    if (ch === delimiter) {
      row.push(cell);
      cell = '';
      i += 1;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && input[i + 1] === '\n') {
        i += 2;
      } else {
        i += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      continue;
    }

    cell += ch;
    i += 1;
  }

  if (inQuotes) {
    throw new Error('Unterminated quoted field in CSV input.');
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

const jsonCsvTool: TextToolDefinition = {
  id: 'json-csv',
  name: 'JSON to CSV Converter',
  category: 'Data Conversion',
  description: 'Convert between JSON arrays and CSV with configurable delimiter and header options.',
  keywords: ['JSON ↔ CSV', 'json', 'csv', 'tsv', 'table', 'spreadsheet', 'convert', 'delimiter'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'json-to-csv',
      choices: [
        { value: 'json-to-csv', label: 'JSON → CSV' },
        { value: 'csv-to-json', label: 'CSV → JSON' },
      ],
    },
    {
      id: 'delimiter',
      label: 'Delimiter',
      type: 'select',
      defaultValue: ',',
      choices: [
        { value: ',', label: 'Comma (,)' },
        { value: ';', label: 'Semicolon (;)' },
        { value: '\t', label: 'Tab (\\t)' },
        { value: '|', label: 'Pipe (|)' },
      ],
    },
    {
      id: 'hasHeader',
      label: 'Include / First Row is Header',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'indent', showWhen: { option: 'mode', is: ['csv-to-json'] },
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: '[{"name":"Alice","age":30},{"name":"Bob","age":25}]',
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) {
      return { output: '', error: 'Please enter JSON or CSV input.' };
    }

    const mode = String(options.mode ?? 'json-to-csv');
    const delimiter = String(options.delimiter ?? ',');
    const hasHeader = Boolean(options.hasHeader ?? true);
    const indent = Number(options.indent ?? 2);

    try {
      if (mode === 'json-to-csv') {
        const parsed: unknown = JSON.parse(input);
        if (!Array.isArray(parsed)) {
          return { output: '', error: 'JSON input must be an array of objects or arrays.' };
        }
        if (parsed.length === 0) {
          return { output: '', info: 'Empty JSON array.' };
        }

        if (Array.isArray(parsed[0])) {
          const lines = parsed.map((row) => {
            if (!Array.isArray(row)) {
              throw new Error('Mixed array types are not supported.');
            }
            return row.map((cell) => escapeCsvCell(cell, delimiter)).join(delimiter);
          });
          return { output: lines.join('\n') };
        }

        const headers: string[] = [];
        const headerSet = new Set<string>();
        for (const item of parsed) {
          if (item === null || typeof item !== 'object' || Array.isArray(item)) {
            return { output: '', error: 'Each element in the JSON array must be an object or array.' };
          }
          for (const key of Object.keys(item as Record<string, unknown>)) {
            if (!headerSet.has(key)) {
              headerSet.add(key);
              headers.push(key);
            }
          }
        }

        const lines: string[] = [];
        if (hasHeader) {
          lines.push(headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter));
        }
        for (const item of parsed) {
          const record = item as Record<string, unknown>;
          lines.push(headers.map((h) => escapeCsvCell(record[h], delimiter)).join(delimiter));
        }
        return { output: lines.join('\n') };
      } else {
        const rows = parseCsv(input.trimEnd(), delimiter);
        if (rows.length === 0) {
          return { output: '[]' };
        }
        if (!hasHeader) {
          return { output: JSON.stringify(rows, null, indent) };
        }
        const headers = rows[0];
        const result = rows.slice(1).map((row) => {
          const obj: Record<string, string> = {};
          headers.forEach((header, idx) => {
            obj[header] = row[idx] ?? '';
          });
          return obj;
        });
        return { output: JSON.stringify(result, null, indent) };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between JSON and CSV.',
      };
    }
  },
};

export default jsonCsvTool;
