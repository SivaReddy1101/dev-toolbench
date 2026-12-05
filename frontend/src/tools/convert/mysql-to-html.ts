import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isBorderLine(line: string): boolean {
  return /^\+[-+]+\+$/.test(line.trim());
}

function parsePipeRow(line: string, trimCells: boolean): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) {
    return null;
  }
  const inner = trimmed.slice(1, -1);
  return inner.split('|').map((cell) => (trimCells ? cell.trim() : cell));
}

const mysqlToHtmlTool: TextToolDefinition = {
  id: 'mysql-to-html',
  name: 'MySQL Output to HTML Table',
  category: 'HTML, Markdown & Tables',
  description: 'Convert MySQL CLI ASCII table output (+---+ / | col |) into an HTML <table>.',
  keywords: ['MySQL Console Table → HTML Table', 'mysql ascii → html table', 'mysql', 'sql', 'ascii', 'cli', 'table', 'html'],
  kind: 'text',
  allowSwap: false,
  options: [
    {
      id: 'pretty',
      label: 'Pretty Print HTML',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'trimCells',
      label: 'Trim Cell Whitespace',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  inputLabel: 'MySQL CLI Output',
  outputLabel: 'HTML Table',
  inputPlaceholder:
    '+----+-------+\n| id | name  |\n+----+-------+\n|  1 | Alice |\n+----+-------+',
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) {
      return { output: '', error: 'Please enter MySQL CLI table output.' };
    }

    const pretty = Boolean(options.pretty ?? true);
    const trimCells = Boolean(options.trimCells ?? true);

    const lines = input
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const rows: string[][] = [];
    let borderCount = 0;
    let headerRowCount = 0;

    for (const line of lines) {
      if (isBorderLine(line)) {
        borderCount++;
        if (borderCount === 2 && rows.length > 0) {
          headerRowCount = rows.length;
        }
        continue;
      }
      const cells = parsePipeRow(line, trimCells);
      if (cells) {
        rows.push(cells);
      }
    }

    if (rows.length === 0) {
      return {
        output: '',
        error: 'No valid MySQL ASCII table rows (| col |) found in input.',
      };
    }

    const headers = headerRowCount > 0 ? rows[0] : rows[0];
    const bodyRows = headerRowCount > 0 ? rows.slice(headerRowCount) : rows.slice(1);

    const nl = pretty ? '\n' : '';
    const i1 = pretty ? '  ' : '';
    const i2 = pretty ? '    ' : '';
    const i3 = pretty ? '      ' : '';

    const ths = headers.map((h) => `${i3}<th>${escapeHtml(h)}</th>`).join(nl);
    const trs = bodyRows
      .map((row) => {
        const tds = headers
          .map((_, idx) => `${i3}<td>${escapeHtml(row[idx] ?? '')}</td>`)
          .join(nl);
        return `${i2}<tr>${nl}${tds}${nl}${i2}</tr>`;
      })
      .join(nl);

    const parts = [
      '<table>',
      `${i1}<thead>`,
      `${i2}<tr>`,
      ths,
      `${i2}</tr>`,
      `${i1}</thead>`,
      `${i1}<tbody>`,
      ...(trs ? [trs] : []),
      `${i1}</tbody>`,
      '</table>',
    ];

    return { output: parts.join(nl) };
  },
};

export default mysqlToHtmlTool;
