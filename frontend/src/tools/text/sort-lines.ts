import type { TextToolDefinition, ToolOptionValues } from '../types';

type SortOrder =
  | 'asc'
  | 'desc'
  | 'natural'
  | 'natural-desc'
  | 'length-asc'
  | 'length-desc'
  | 'numeric'
  | 'numeric-desc'
  | 'ip'
  | 'date'
  | 'reverse';

function compareAlpha(a: string, b: string, caseSensitive: boolean): number {
  const ka = caseSensitive ? a : a.toLowerCase();
  const kb = caseSensitive ? b : b.toLowerCase();
  if (ka < kb) return -1;
  if (ka > kb) return 1;
  return 0;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const collatorCase = new Intl.Collator(undefined, { numeric: true, sensitivity: 'variant', caseFirst: 'upper' });

function numericCompare(a: string, b: string): number | null {
  const na = a.trim() === '' ? Number.NaN : Number(a.trim().replace(/,/g, ''));
  const nb = b.trim() === '' ? Number.NaN : Number(b.trim().replace(/,/g, ''));
  const aOk = Number.isFinite(na);
  const bOk = Number.isFinite(nb);
  if (aOk && bOk) return na - nb;
  if (aOk) return -1;
  if (bOk) return 1;
  return null;
}

function ipKey(s: string): number[] | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})/);
  return m ? m.slice(1).map(Number) : null;
}

/** Picks the text to sort by: the whole line or one column of it. */
function sortKey(line: string, column: number, delimiter: string): string {
  if (column <= 0) return line;
  const parts = delimiter === 'whitespace' ? line.trim().split(/\s+/) : line.split(delimiter === '\\t' ? '\t' : delimiter);
  return parts[column - 1] ?? '';
}

const sortLinesTool: TextToolDefinition = {
  id: 'sort-lines',
  name: 'Line Sorter',
  category: 'Text Editing',
  description:
    'Sort lines A→Z, naturally (file2 before file10), by number, length, IP address or date, or by one column; optionally remove duplicates.',
  keywords: ['Sort Lines', 'sort', 'order', 'alphabetical', 'length', 'numeric', 'natural', 'lines', 'reverse', 'column', 'ip'],
  kind: 'text',
  inputPlaceholder: 'Paste lines to sort...',
  outputPlaceholder: 'Sorted lines will appear here...',
  options: [
    {
      id: 'order',
      label: 'Sort order',
      type: 'select',
      defaultValue: 'asc',
      choices: [
        { value: 'asc', label: 'A → Z' },
        { value: 'desc', label: 'Z → A' },
        { value: 'natural', label: 'Natural (item2 < item10)' },
        { value: 'natural-desc', label: 'Natural, reversed' },
        { value: 'numeric', label: 'Number 1 → 9' },
        { value: 'numeric-desc', label: 'Number 9 → 1' },
        { value: 'length-asc', label: 'Shortest first' },
        { value: 'length-desc', label: 'Longest first' },
        { value: 'ip', label: 'IP address' },
        { value: 'date', label: 'Date / time' },
        { value: 'reverse', label: 'Reverse current order' },
      ],
    },
    { id: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: true },
    { id: 'column', label: 'Sort by column (0 = whole line)', type: 'number', defaultValue: 0, min: 0, max: 100 },
    {
      id: 'delimiter', showWhen: { option: 'column', not: [0] },
      label: 'Column delimiter',
      type: 'select',
      defaultValue: ',',
      choices: [
        { value: ',', label: 'Comma' },
        { value: '\\t', label: 'Tab' },
        { value: ';', label: 'Semicolon' },
        { value: '|', label: 'Pipe' },
        { value: 'whitespace', label: 'Spaces' },
      ],
    },
    { id: 'unique', label: 'Remove duplicates', type: 'boolean', defaultValue: false },
    { id: 'removeEmpty', label: 'Remove empty lines', type: 'boolean', defaultValue: false },
    { id: 'trim', label: 'Trim lines', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const order = (options.order as SortOrder) || 'asc';
    const caseSensitive = options.caseSensitive !== false;
    const column = Math.max(0, Math.trunc(Number(options.column) || 0));
    const delimiter = typeof options.delimiter === 'string' ? options.delimiter : ',';
    let lines = input.split(/\r?\n/);
    if (options.trim) lines = lines.map((l) => l.trim());
    if (options.removeEmpty) lines = lines.filter((l) => l.trim() !== '');
    if (options.unique) {
      const seen = new Set<string>();
      lines = lines.filter((l) => {
        const k = caseSensitive ? l : l.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    let sorted: string[];
    if (order === 'reverse') {
      sorted = [...lines].reverse();
    } else {
      const key = (l: string) => sortKey(l, column, delimiter);
      sorted = [...lines].sort((la, lb) => {
        const a = key(la);
        const b = key(lb);
        switch (order) {
          case 'desc':
            return compareAlpha(b, a, caseSensitive);
          case 'natural':
            return (caseSensitive ? collatorCase : collator).compare(a, b);
          case 'natural-desc':
            return (caseSensitive ? collatorCase : collator).compare(b, a);
          case 'length-asc':
            return a.length - b.length || compareAlpha(a, b, caseSensitive);
          case 'length-desc':
            return b.length - a.length || compareAlpha(a, b, caseSensitive);
          case 'numeric':
            return numericCompare(a, b) ?? compareAlpha(a, b, caseSensitive);
          case 'numeric-desc': {
            const r = numericCompare(b, a);
            return r === null ? compareAlpha(a, b, caseSensitive) : r;
          }
          case 'ip': {
            const ka = ipKey(a);
            const kb = ipKey(b);
            if (ka && kb) {
              for (let i = 0; i < 4; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
              return 0;
            }
            if (ka) return -1;
            if (kb) return 1;
            return compareAlpha(a, b, caseSensitive);
          }
          case 'date': {
            const da = Date.parse(a.trim());
            const db = Date.parse(b.trim());
            if (!Number.isNaN(da) && !Number.isNaN(db)) return da - db;
            if (!Number.isNaN(da)) return -1;
            if (!Number.isNaN(db)) return 1;
            return compareAlpha(a, b, caseSensitive);
          }
          case 'asc':
          default:
            return compareAlpha(a, b, caseSensitive);
        }
      });
    }

    return {
      output: sorted.join('\n'),
      info: `Sorted ${sorted.length} line${sorted.length === 1 ? '' : 's'}`,
    };
  },
};

export default sortLinesTool;
