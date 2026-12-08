import type { TextToolDefinition, ToolOptionValues } from '../types';

export function parseCsv(input: string, delimiter: string): string[][] {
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

function formatCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  return str.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function buildMarkdownTable(
  headers: string[],
  rows: string[][],
  alignment: string,
  padColumns: boolean
): string {
  const widths = headers.map((h, colIdx) => {
    const maxData = rows.reduce((max, row) => Math.max(max, (row[colIdx] ?? '').length), 0);
    return Math.max(3, h.length, maxData);
  });

  const makeSeparator = (width: number): string => {
    const len = padColumns ? width : 3;
    if (alignment === 'center') {
      return `:${'-'.repeat(Math.max(1, len - 2))}:`;
    }
    if (alignment === 'right') {
      return `${'-'.repeat(Math.max(2, len - 1))}:`;
    }
    return `:${'-'.repeat(Math.max(2, len - 1))}`;
  };

  const formatRow = (cells: string[]): string => {
    const formatted = headers.map((_, idx) => {
      const val = cells[idx] ?? '';
      return padColumns ? val.padEnd(widths[idx], ' ') : val;
    });
    return `| ${formatted.join(' | ')} |`;
  };

  const sepRow = `| ${widths.map((w) => makeSeparator(w)).join(' | ')} |`;
  return [formatRow(headers), sepRow, ...rows.map(formatRow)].join('\n');
}

const csvJsonToMarkdownTool: TextToolDefinition = {
  id: 'csv-json-to-markdown',
  name: 'Markdown Table Generator',
  category: 'HTML, Markdown & Tables',
  description: 'Convert CSV or a JSON array into a formatted Markdown table.',
  keywords: ['CSV / JSON → Markdown Table', 'csv', 'json', 'markdown', 'md', 'table', 'github'],
  kind: 'text',
  allowSwap: false,
  options: [
    {
      id: 'format',
      label: 'Input Format',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'json', label: 'JSON Array' },
        { value: 'csv', label: 'CSV' },
      ],
    },
    {
      id: 'delimiter',
      label: 'CSV Delimiter',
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
      id: 'alignment',
      label: 'Column Alignment',
      type: 'select',
      defaultValue: 'left',
      choices: [
        { value: 'left', label: 'Left (:---)' },
        { value: 'center', label: 'Center (:---:)' },
        { value: 'right', label: 'Right (---:)' },
      ],
    },
    {
      id: 'padColumns',
      label: 'Pad Columns',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  inputLabel: 'CSV or JSON Input',
  outputLabel: 'Markdown Table',
  inputPlaceholder: '[{"name":"Alice","score":95},{"name":"Bob","score":88}]',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter CSV or JSON array input.' };
    }

    const formatOpt = String(options.format ?? 'auto');
    const delimiter = String(options.delimiter ?? ',');
    const alignment = String(options.alignment ?? 'left');
    const padColumns = Boolean(options.padColumns ?? true);

    const isJson =
      formatOpt === 'json' ||
      (formatOpt === 'auto' && (trimmed.startsWith('[') || trimmed.startsWith('{')));

    try {
      if (isJson) {
        const parsed: unknown = JSON.parse(trimmed);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          return { output: '', error: 'JSON input must be a non-empty array.' };
        }
        if (Array.isArray(parsed[0])) {
          const headers = (parsed[0] as unknown[]).map(formatCell);
          const rows = parsed.slice(1).map((r) => {
            if (!Array.isArray(r)) throw new Error('Mixed row types in JSON array.');
            return headers.map((_, idx) => formatCell(r[idx]));
          });
          return { output: buildMarkdownTable(headers, rows, alignment, padColumns) };
        }

        const headers: string[] = [];
        const headerSet = new Set<string>();
        const records: Record<string, unknown>[] = [];
        for (const item of parsed) {
          if (item === null || typeof item !== 'object' || Array.isArray(item)) {
            return { output: '', error: 'JSON array elements must be objects or arrays.' };
          }
          const rec = item as Record<string, unknown>;
          records.push(rec);
          for (const key of Object.keys(rec)) {
            if (!headerSet.has(key)) {
              headerSet.add(key);
              headers.push(key);
            }
          }
        }
        const rows = records.map((rec) => headers.map((h) => formatCell(rec[h])));
        return {
          output: buildMarkdownTable(headers.map(formatCell), rows, alignment, padColumns),
        };
      } else {
        const csvRows = parseCsv(trimmed, delimiter);
        if (csvRows.length === 0) {
          return { output: '', error: 'No rows found in CSV input.' };
        }
        const headers = csvRows[0].map(formatCell);
        const rows = csvRows
          .slice(1)
          .map((row) => headers.map((_, idx) => formatCell(row[idx] ?? '')));
        return { output: buildMarkdownTable(headers, rows, alignment, padColumns) };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert to Markdown table.',
      };
    }
  },
};

export default csvJsonToMarkdownTool;
