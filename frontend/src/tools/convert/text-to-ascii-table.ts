import type { TextToolDefinition, ToolOptionValues } from '../types';
import { parseCsv } from './csv-json-to-markdown';

type Align = 'left' | 'center' | 'right';

// East Asian wide and fullwidth blocks, as [first, last] code points.
const WIDE: [number, number][] = [
  [0x1100, 0x115f], [0x2e80, 0x303e], [0x3041, 0x33ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff],
  [0xa000, 0xa4cf], [0xa960, 0xa97f], [0xac00, 0xd7a3], [0xf900, 0xfaff], [0xfe10, 0xfe19],
  [0xfe30, 0xfe6f], [0xff00, 0xff60], [0xffe0, 0xffe6], [0x1f200, 0x1f2ff], [0x20000, 0x3fffd],
];
const segmenter = new Intl.Segmenter();

/** Columns a string takes in a monospace font (CJK and emoji take two). */
export function displayWidth(text: string): number {
  let width = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (/^[\p{Mn}\p{Me}\p{Cf}\p{Cc}]+$/u.test(segment)) continue;
    const code = segment.codePointAt(0)!;
    const wide =
      /\p{Emoji_Presentation}|️|\p{Regional_Indicator}/u.test(segment) ||
      WIDE.some(([a, b]) => code >= a && code <= b);
    width += wide ? 2 : 1;
  }
  return width;
}

function detectFormat(line: string): string {
  if (line.includes('\t')) return 'tsv';
  if (line.includes('|')) return 'pipe';
  if (line.includes(',')) return 'csv';
  if (line.includes(';')) return 'semicolon';
  return 'spaces';
}

function parseRows(input: string, format: string): string[][] {
  if (format === 'csv') return parseCsv(input, ',');
  if (format === 'semicolon') return parseCsv(input, ';');
  const lines = input.split(/\r\n?|\n/).filter((l) => l.trim());
  if (format === 'tsv') return lines.map((l) => l.split('\t'));
  if (format === 'pipe') {
    // Border and separator lines are dropped, so an existing table can be pasted and restyled.
    return lines
      .filter((l) => !/^[\s|:+=-]*(-{2}|={2})[\s|:+=-]*$/.test(l))
      .map((l) => l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/))
      .map((cells) => cells.map((c) => c.replace(/\\\|/g, '|')));
  }
  // Aligned columns (2+ spaces) keep single spaces inside a cell; otherwise every space splits.
  const gap = /\S\s{2,}\S/.test(lines[0] ?? '') ? /\s{2,}/ : /\s+/;
  return lines.map((l) => l.trim().split(gap));
}

const isNumber = (s: string) => /^[+-]?[$€£₹]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?%?$/.test(s) && /\d/.test(s);

function pad(text: string, width: number, align: Align): string {
  const space = width - displayWidth(text);
  const left = align === 'right' ? space : align === 'center' ? Math.floor(space / 2) : 0;
  return ' '.repeat(left) + text + ' '.repeat(space - left);
}

const BOXES = {
  ascii: { h: '-', v: '|', top: '+++', mid: '+++', bottom: '+++' },
  unicode: { h: '─', v: '│', top: '┌┬┐', mid: '├┼┤', bottom: '└┴┘' },
};

function render(
  header: string[] | null,
  body: string[][],
  aligns: Align[],
  style: string,
  padding: number,
): string {
  const markdown = style === 'markdown';
  const cell = (s: string) =>
    markdown ? s.replace(/\|/g, '\\|').replace(/\n/g, '<br>') : s;
  const head = header?.map(cell) ?? null;
  const rows = body.map((r) => r.map(cell));
  const widths = aligns.map((_, i) =>
    [...(head ? [head] : []), ...rows].reduce(
      (max, r) => Math.max(max, ...r[i].split('\n').map(displayWidth)),
      markdown ? 3 : 1,
    ),
  );
  const gap = ' '.repeat(padding);

  // A cell with line breaks makes its row several lines tall.
  const lines = (row: string[], edge: string, joiner: string): string[] => {
    const parts = row.map((c) => c.split('\n'));
    const height = Math.max(...parts.map((p) => p.length));
    return Array.from({ length: height }, (_, n) => {
      const cells = parts.map((p, i) => pad(p[n] ?? '', widths[i], aligns[i]));
      return edge
        ? edge + cells.map((c) => gap + c + gap).join(joiner) + edge
        : cells.join(joiner).trimEnd();
    });
  };

  if (markdown) {
    const separator = widths.map((w, i) => {
      const n = w + padding * 2;
      if (aligns[i] === 'center') return `:${'-'.repeat(n - 2)}:`;
      if (aligns[i] === 'right') return `${'-'.repeat(n - 1)}:`;
      return '-'.repeat(n);
    });
    return [
      ...lines(head ?? widths.map(() => ''), '|', '|'),
      `|${separator.join('|')}|`,
      ...rows.flatMap((r) => lines(r, '|', '|')),
    ].join('\n');
  }

  if (style === 'compact') {
    const joiner = ' '.repeat(Math.max(1, padding * 2));
    return [
      ...(head ? [...lines(head, '', joiner), widths.map((w) => '-'.repeat(w)).join(joiner)] : []),
      ...rows.flatMap((r) => lines(r, '', joiner)),
    ].join('\n');
  }

  const box = style === 'unicode' ? BOXES.unicode : BOXES.ascii;
  const rule = ([l, m, r]: string) => l + widths.map((w) => box.h.repeat(w + padding * 2)).join(m) + r;
  return [
    rule(box.top),
    ...(head ? [...lines(head, box.v, box.v), rule(box.mid)] : []),
    ...rows.flatMap((r) => lines(r, box.v, box.v)),
    rule(box.bottom),
  ].join('\n');
}

const ALIGN_LETTERS: Record<string, Align> = { l: 'left', c: 'center', r: 'right' };

const textToAsciiTableTool: TextToolDefinition = {
  id: 'text-to-ascii-table',
  name: 'Text to ASCII Table',
  category: 'HTML, Markdown & Tables',
  description:
    'Turn CSV, TSV, pipe or space separated text into a plain-text table with ASCII, box-drawing, Markdown or borderless style.',
  keywords: ['ascii table generator', 'text table', 'plain text table', 'box drawing table', 'csv to table', 'tsv', 'format table'],
  kind: 'text',
  allowSwap: false,
  inputMode: 'compact',
  noWrapOutput: true,
  options: [
    {
      id: 'format',
      label: 'Columns Separated By',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'csv', label: 'Comma (CSV)' },
        { value: 'tsv', label: 'Tab (TSV)' },
        { value: 'pipe', label: 'Pipe (|)' },
        { value: 'semicolon', label: 'Semicolon (;)' },
        { value: 'spaces', label: 'Spaces' },
      ],
    },
    {
      id: 'style',
      label: 'Border Style',
      type: 'select',
      defaultValue: 'ascii',
      choices: [
        { value: 'ascii', label: 'ASCII (+-|)' },
        { value: 'unicode', label: 'Box drawing (┌─┐)' },
        { value: 'markdown', label: 'Markdown' },
        { value: 'compact', label: 'None (compact)' },
      ],
    },
    {
      id: 'align',
      label: 'Alignment',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto (numbers right)' },
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' },
      ],
    },
    {
      id: 'columnAlign',
      label: 'Per-column Alignment',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. l,c,r',
      description: 'One letter per column: l, c or r. Leave a column empty to use Alignment.',
    },
    { id: 'header', label: 'First Row is Header', type: 'boolean', defaultValue: true },
    { id: 'padding', label: 'Padding', type: 'number', defaultValue: 1, min: 0, max: 8 },
  ],
  inputLabel: 'Rows of Text',
  outputLabel: 'Text Table',
  inputPlaceholder: 'name,qty,price\nApple,10,0.50\nBanana,6,0.25',
  examples: [
    {
      label: 'File signatures',
      input:
        'First bytes (hex),As characters,Format\n50 4b 03 04,PK..,"ZIP (and .docx, .xlsx)"\n4d 5a,MZ,"Windows program (.exe, .dll)"',
    },
  ],
  reference: [
    {
      title: 'How auto-detect splits columns (looks at the first line)',
      columns: ['First line has', 'Split on'],
      rows: [
        ['a tab', 'Tabs (pasted from a spreadsheet)'],
        ['|', 'Pipes; existing border lines are ignored'],
        [',', 'Commas; quote a cell that contains one'],
        [';', 'Semicolons'],
        ['none of these', '2 or more spaces, or any space if there are none'],
      ],
      note: 'Emoji and CJK characters count as two columns. They line up only in fonts that draw them double width.',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    let format = String(options.format ?? 'auto');
    if (format === 'auto') {
      // Quoted cells and border lines say nothing about the separator.
      const lines = input.replace(/"[^"]*"/g, 'q').split(/\r\n?|\n/);
      format = detectFormat(lines.find((l) => l.trim() && !/^[\s|:+=-]+$/.test(l)) ?? '');
    }

    let parsed: string[][];
    try {
      parsed = parseRows(input, format)
        .map((r) => r.map((c) => c.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim()))
        .filter((r) => r.some((c) => c));
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Could not read the input.' };
    }
    if (!parsed.length) return { output: '', error: 'No rows found in the input.' };

    const columns = parsed.reduce((max, r) => Math.max(max, r.length), 0);
    const rows = parsed.map((r) => Array.from({ length: columns }, (_, i) => r[i] ?? ''));
    const hasHeader = Boolean(options.header ?? true);
    const header = hasHeader ? rows[0] : null;
    const body = hasHeader ? rows.slice(1) : rows;

    const base = String(options.align ?? 'auto');
    const perColumn = String(options.columnAlign ?? '').toLowerCase().split(',');
    const aligns = Array.from({ length: columns }, (_, i): Align => {
      const own = ALIGN_LETTERS[perColumn[i]?.trim()[0] ?? ''];
      if (own) return own;
      if (base !== 'auto') return base as Align;
      const values = body.map((r) => r[i]).filter(Boolean);
      return values.length && values.every(isNumber) ? 'right' : 'left';
    });

    const padding = Math.min(8, Math.max(0, Math.floor(Number(options.padding ?? 1)) || 0));
    return { output: render(header, body, aligns, String(options.style ?? 'ascii'), padding) };
  },
};

export default textToAsciiTableTool;
