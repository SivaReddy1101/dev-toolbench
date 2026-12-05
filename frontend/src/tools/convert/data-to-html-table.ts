import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function extractXmlRows(parsed: unknown): Record<string, unknown>[] {
  if (Array.isArray(parsed)) {
    return parsed.filter(
      (item): item is Record<string, unknown> => item !== null && typeof item === 'object'
    );
  }
  if (parsed === null || typeof parsed !== 'object') return [];
  const rec = parsed as Record<string, unknown>;
  const keys = Object.keys(rec).filter((k) => !k.startsWith('?'));
  if (keys.length === 1) {
    const rootVal = rec[keys[0]];
    if (Array.isArray(rootVal)) {
      return rootVal.filter(
        (item): item is Record<string, unknown> => item !== null && typeof item === 'object'
      );
    }
    if (rootVal !== null && typeof rootVal === 'object') {
      const inner = rootVal as Record<string, unknown>;
      const innerKeys = Object.keys(inner);
      if (innerKeys.length === 1) {
        const listVal = inner[innerKeys[0]];
        if (Array.isArray(listVal)) {
          return listVal.filter(
            (item): item is Record<string, unknown> => item !== null && typeof item === 'object'
          );
        }
        if (listVal !== null && typeof listVal === 'object') {
          return [listVal as Record<string, unknown>];
        }
      }
      return [inner];
    }
  }
  return [rec];
}

function recordsToTable(records: Record<string, unknown>[]): { headers: string[]; rows: string[][] } {
  const headers: string[] = [];
  const headerSet = new Set<string>();
  for (const rec of records) {
    for (const k of Object.keys(rec)) {
      if (!headerSet.has(k)) {
        headerSet.add(k);
        headers.push(k);
      }
    }
  }
  const rows = records.map((rec) => headers.map((h) => escapeHtml(rec[h])));
  return { headers: headers.map((h) => escapeHtml(h)), rows };
}

function renderHtmlTable(headers: string[], rows: string[][], pretty: boolean): string {
  const nl = pretty ? '\n' : '';
  const i1 = pretty ? '  ' : '';
  const i2 = pretty ? '    ' : '';
  const i3 = pretty ? '      ' : '';

  const ths = headers.map((h) => `${i3}<th>${h}</th>`).join(nl);
  const trs = rows
    .map((row) => {
      const tds = row.map((cell) => `${i3}<td>${cell}</td>`).join(nl);
      return `${i2}<tr>${nl}${tds}${nl}${i2}</tr>`;
    })
    .join(nl);

  return [
    `<table>`,
    `${i1}<thead>`,
    `${i2}<tr>`,
    ths,
    `${i2}</tr>`,
    `${i1}</thead>`,
    `${i1}<tbody>`,
    trs,
    `${i1}</tbody>`,
    `</table>`,
  ].join(nl);
}

const dataToHtmlTableTool: TextToolDefinition = {
  id: 'data-to-html-table',
  name: 'HTML Table Generator',
  category: 'HTML, Markdown & Tables',
  description: 'Convert CSV, JSON arrays, or XML records into an HTML <table>.',
  keywords: ['CSV / JSON / XML → HTML Table', 'data → html table', 'csv', 'json', 'xml', 'html', 'table', 'convert'],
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
        { value: 'json', label: 'JSON' },
        { value: 'csv', label: 'CSV' },
        { value: 'xml', label: 'XML' },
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
      id: 'pretty',
      label: 'Pretty Print HTML',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  inputLabel: 'Data Input (CSV, JSON, or XML)',
  outputLabel: 'HTML Table',
  inputPlaceholder: '[{"name":"Alice","role":"Admin"},{"name":"Bob","role":"User"}]',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter CSV, JSON, or XML input.' };
    }

    const formatOpt = String(options.format ?? 'auto');
    const delimiter = String(options.delimiter ?? ',');
    const pretty = Boolean(options.pretty ?? true);

    const detected =
      formatOpt === 'auto'
        ? trimmed.startsWith('[') || trimmed.startsWith('{')
          ? 'json'
          : trimmed.startsWith('<')
            ? 'xml'
            : 'csv'
        : formatOpt;

    try {
      if (detected === 'json') {
        const parsed: unknown = JSON.parse(trimmed);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          return { output: '', error: 'JSON input must be a non-empty array.' };
        }
        if (Array.isArray(parsed[0])) {
          const headers = (parsed[0] as unknown[]).map((h) => escapeHtml(h));
          const rows = parsed.slice(1).map((r) => {
            if (!Array.isArray(r)) throw new Error('Mixed row types in JSON array.');
            return headers.map((_, idx) => escapeHtml(r[idx]));
          });
          return { output: renderHtmlTable(headers, rows, pretty) };
        }
        const records = parsed.map((item) => {
          if (item === null || typeof item !== 'object' || Array.isArray(item)) {
            throw new Error('JSON array elements must be objects or arrays.');
          }
          return item as Record<string, unknown>;
        });
        const { headers, rows } = recordsToTable(records);
        return { output: renderHtmlTable(headers, rows, pretty) };
      }

      if (detected === 'xml') {
        const valid = XMLValidator.validate(trimmed);
        if (valid !== true) {
          return { output: '', error: `Invalid XML: ${valid.err.msg}` };
        }
        const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
        const parsed: unknown = parser.parse(trimmed);
        const records = extractXmlRows(parsed);
        if (records.length === 0) {
          return { output: '', error: 'Could not extract table rows from XML.' };
        }
        const { headers, rows } = recordsToTable(records);
        return { output: renderHtmlTable(headers, rows, pretty) };
      }

      const csvRows = parseCsv(trimmed, delimiter);
      if (csvRows.length === 0) {
        return { output: '', error: 'No rows found in CSV input.' };
      }
      const headers = csvRows[0].map((h) => escapeHtml(h));
      const rows = csvRows
        .slice(1)
        .map((row) => headers.map((_, idx) => escapeHtml(row[idx] ?? '')));
      return { output: renderHtmlTable(headers, rows, pretty) };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert data to HTML table.',
      };
    }
  },
};

export default dataToHtmlTableTool;
