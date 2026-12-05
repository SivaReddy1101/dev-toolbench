import { XMLBuilder } from 'fast-xml-parser';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

function stripTagsAndDecode(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, '')).trim();
}

function parseHtmlTable(html: string): string[][] {
  const tableMatch = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
  const content = tableMatch ? tableMatch[1] : html;
  const trMatches = content.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi);
  if (!trMatches || trMatches.length === 0) {
    return [];
  }

  const rows: string[][] = [];
  for (const tr of trMatches) {
    const cellMatches = tr.match(/<(th|td)\b[^>]*>[\s\S]*?<\/\1>/gi);
    if (!cellMatches || cellMatches.length === 0) continue;
    const row = cellMatches.map((cell) => {
      const inner = cell.replace(/^<(?:th|td)\b[^>]*>/i, '').replace(/<\/(?:th|td)>$/i, '');
      return stripTagsAndDecode(inner);
    });
    rows.push(row);
  }
  return rows;
}

function escapeCsvCell(value: string, delimiter: string): string {
  if (
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r')
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

const htmlTableToDataTool: TextToolDefinition = {
  id: 'html-table-to-data',
  name: 'HTML Table to CSV & JSON',
  category: 'HTML, Markdown & Tables',
  description: 'Extract an HTML <table> into JSON, CSV, or XML.',
  keywords: ['HTML Table → CSV / JSON', 'html table → data', 'html', 'table', 'json', 'csv', 'xml', 'extract', 'scrape'],
  kind: 'text',
  allowSwap: false,
  options: [
    {
      id: 'outputFormat',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'json',
      choices: [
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
      id: 'indent',
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'HTML Table',
  outputLabel: 'Extracted Data',
  inputPlaceholder: '<table><tr><th>name</th><th>age</th></tr><tr><td>Alice</td><td>30</td></tr></table>',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter an HTML table.' };
    }

    const outputFormat = String(options.outputFormat ?? 'json');
    const delimiter = String(options.delimiter ?? ',');
    const indent = Number(options.indent ?? 2);

    try {
      const rows = parseHtmlTable(trimmed);
      if (rows.length === 0) {
        return { output: '', error: 'No <tr> table rows found in HTML input.' };
      }

      if (outputFormat === 'csv') {
        const lines = rows.map((row) =>
          row.map((cell) => escapeCsvCell(cell, delimiter)).join(delimiter)
        );
        return { output: lines.join('\n') };
      }

      const headers = rows[0].map((h, idx) => h || `col${idx + 1}`);
      const objects = rows.slice(1).map((row) => {
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          obj[h] = row[idx] ?? '';
        });
        return obj;
      });

      if (outputFormat === 'xml') {
        const builder = new XMLBuilder({ format: true, indentBy: '  ' });
        return { output: builder.build({ rows: { row: objects } }).trimEnd() };
      }

      return { output: JSON.stringify(objects, null, indent) };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to parse HTML table.',
      };
    }
  },
};

export default htmlTableToDataTool;
