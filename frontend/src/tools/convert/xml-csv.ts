import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';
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

function extractRowsFromXmlObj(parsed: unknown): Record<string, unknown>[] {
  if (Array.isArray(parsed)) {
    return parsed.filter(
      (item): item is Record<string, unknown> => item !== null && typeof item === 'object'
    );
  }
  if (parsed === null || typeof parsed !== 'object') {
    return [];
  }

  const record = parsed as Record<string, unknown>;
  const keys = Object.keys(record).filter((k) => !k.startsWith('?'));
  if (keys.length === 1) {
    const rootVal = record[keys[0]];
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
  return [record];
}

const xmlCsvTool: TextToolDefinition = {
  id: 'xml-csv',
  name: 'XML to CSV Converter',
  category: 'Data Conversion',
  description: 'Convert between XML records and CSV tables.',
  keywords: ['XML ↔ CSV', 'xml', 'csv', 'convert', 'table', 'rows'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'xml-to-csv',
      choices: [
        { value: 'xml-to-csv', label: 'XML → CSV' },
        { value: 'csv-to-xml', label: 'CSV → XML' },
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
      id: 'rootTag', showWhen: { option: 'mode', is: ['csv-to-xml'] },
      label: 'Root tag',
      type: 'text',
      defaultValue: 'rows',
      placeholder: 'rows',
    },
    {
      id: 'rowTag', showWhen: { option: 'mode', is: ['csv-to-xml'] },
      label: 'Row tag',
      type: 'text',
      defaultValue: 'row',
      placeholder: 'row',
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: '<rows><row><name>Alice</name><age>30</age></row></rows>',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter XML or CSV input.' };
    }

    const mode = String(options.mode ?? 'xml-to-csv');
    const delimiter = String(options.delimiter ?? ',');
    const rootTag = String(options.rootTag ?? 'rows').trim() || 'rows';
    const rowTag = String(options.rowTag ?? 'row').trim() || 'row';

    try {
      if (mode === 'xml-to-csv') {
        const validation = XMLValidator.validate(trimmed);
        if (validation !== true) {
          return {
            output: '',
            error: `Invalid XML: ${validation.err.msg} (line ${validation.err.line})`,
          };
        }
        const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
        const parsed: unknown = parser.parse(trimmed);
        const rows = extractRowsFromXmlObj(parsed);
        if (rows.length === 0) {
          return { output: '', error: 'Could not extract tabular rows from XML.' };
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

        const lines = [
          headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter),
          ...rows.map((r) => headers.map((h) => escapeCsvCell(r[h], delimiter)).join(delimiter)),
        ];
        return { output: lines.join('\n') };
      } else {
        const rows = parseCsv(trimmed, delimiter);
        if (rows.length < 2) {
          return { output: '', error: 'CSV must include a header row and at least one data row.' };
        }
        const headers = rows[0].map((h, idx) => h.trim() || `col${idx + 1}`);
        const objects = rows.slice(1).map((row) => {
          const obj: Record<string, string> = {};
          headers.forEach((h, idx) => {
            obj[h] = row[idx] ?? '';
          });
          return obj;
        });
        const builder = new XMLBuilder({ format: true, indentBy: '  ' });
        const xml = builder.build({ [rootTag]: { [rowTag]: objects } });
        return { output: xml.trimEnd() };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between XML and CSV.',
      };
    }
  },
};

export default xmlCsvTool;
