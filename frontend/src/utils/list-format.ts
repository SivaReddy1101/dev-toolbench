/**
 * Shared engine for tools that take a list of values and write it back in another shape:
 * 'a','b'  /  "a","b"  /  a,b  /  IN (...)  /  one per line, and so on.
 */

export type SplitMode =
  | 'auto'
  | 'newline'
  | 'comma'
  | 'tab'
  | 'semicolon'
  | 'pipe'
  | 'whitespace'
  | 'custom';

export type QuoteStyle = 'auto' | 'single' | 'double' | 'backtick' | 'bracket' | 'none' | 'nstring';
export type EscapeStyle = 'double' | 'backslash' | 'none';
export type SortMode = 'none' | 'asc' | 'desc' | 'numeric' | 'numeric-desc';
export type CaseMode = 'keep' | 'upper' | 'lower';

export const SEPARATORS: Record<string, { label: string; value: string }> = {
  'comma-space': { label: ',␠  (a, b)', value: ', ' },
  comma: { label: ',  (a,b)', value: ',' },
  'newline-comma': { label: 'Comma at line end (a,⏎b)', value: ',\n' },
  'leading-comma': { label: 'Comma at line start (a⏎, b)', value: '\n, ' },
  newline: { label: 'New line only', value: '\n' },
  space: { label: 'Space', value: ' ' },
  semicolon: { label: ';  (a;b)', value: ';' },
  pipe: { label: '|  (a|b)', value: '|' },
  tab: { label: 'Tab', value: '\t' },
  'or-newline': { label: 'OR on new line', value: '\nOR ' },
  custom: { label: 'Custom…', value: ', ' },
};

/** Turns "\n", "\t" written in a text box into real characters. */
export function unescapeSeparator(text: string): string {
  return text.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r');
}

const SPLIT_CHARS: Record<Exclude<SplitMode, 'custom' | 'whitespace'>, string[]> = {
  auto: ['\n', ',', '\t', ';'],
  newline: ['\n'],
  comma: [','],
  tab: ['\t'],
  semicolon: [';'],
  pipe: ['|'],
};

/**
 * Splits text into raw values. Text inside '...' or "..." is kept together, so
 * 'Smith, John' stays one value. Line breaks always end a value except in 'custom'
 * and single-separator modes where the user may have a one-line list.
 */
export function splitValues(input: string, mode: SplitMode = 'auto', custom = ''): string[] {
  const text = input.replace(/\r\n?/g, '\n');
  if (mode === 'whitespace') {
    return text.split(/\s+/).filter((t) => t.length > 0);
  }
  if (mode === 'custom') {
    const sep = unescapeSeparator(custom);
    if (!sep) return text.split('\n');
    return text.split('\n').flatMap((line) => line.split(sep));
  }

  const seps = new Set<string>(SPLIT_CHARS[mode]);
  seps.add('\n');
  const out: string[] = [];
  let current = '';
  let quote: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === quote) {
        // doubled quote inside a quoted value ('O''Reilly') stays in the value
        if (text[i + 1] === quote) {
          current += quote;
          i++;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if ((ch === "'" || ch === '"') && current.trim() === '') {
      quote = ch;
      current += ch;
      continue;
    }
    if (seps.has(ch)) {
      out.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  out.push(current);
  return out;
}

/** Removes one layer of quotes or brackets that already wrap a value, and un-doubles inner quotes. */
export function stripWrapping(value: string): string {
  const v = value;
  if (v.length >= 2) {
    const first = v[0];
    const last = v[v.length - 1];
    if ((first === "'" && last === "'") || (first === '"' && last === '"') || (first === '`' && last === '`')) {
      const inner = v.slice(1, -1);
      return inner.split(first + first).join(first).replace(new RegExp(`\\\\${first}`, 'g'), first);
    }
    if (first === '[' && last === ']') return v.slice(1, -1).replace(/]]/g, ']');
    if ((v.startsWith("N'") || v.startsWith("n'")) && last === "'" && v.length >= 3) {
      return v.slice(2, -1).replace(/''/g, "'");
    }
  }
  return v;
}

export function isNumeric(value: string): boolean {
  if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(value)) return false;
  // Keep leading-zero values such as zip codes and account numbers as text.
  if (/^-?0\d/.test(value)) return false;
  return true;
}

export function quoteValue(value: string, style: QuoteStyle, escape: EscapeStyle): string {
  const esc = (q: string) => {
    if (escape === 'double') return value.split(q).join(q + q);
    if (escape === 'backslash') return value.replace(/\\/g, '\\\\').split(q).join('\\' + q);
    return value;
  };
  switch (style) {
    case 'single':
      return `'${esc("'")}'`;
    case 'double':
      return `"${esc('"')}"`;
    case 'backtick':
      return `\`${esc('`')}\``;
    case 'bracket':
      return `[${escape === 'none' ? value : value.replace(/]/g, ']]')}]`;
    case 'nstring':
      return `N'${esc("'")}'`;
    case 'none':
      return value;
    case 'auto':
    default:
      return isNumeric(value) ? value : `'${esc("'")}'`;
  }
}

export interface CleanOptions {
  trim: boolean;
  stripQuotes: boolean;
  dedupe: boolean;
  caseMode: CaseMode;
  sort: SortMode;
  keepEmpty?: boolean;
}

export interface CleanResult {
  values: string[];
  duplicates: number;
  empties: number;
}

export function cleanValues(raw: string[], opts: CleanOptions): CleanResult {
  let empties = 0;
  let duplicates = 0;
  const seen = new Set<string>();
  const values: string[] = [];
  for (const r of raw) {
    let v = opts.trim ? r.trim() : r;
    if (opts.stripQuotes) v = stripWrapping(opts.trim ? v.trim() : v);
    if (opts.caseMode === 'upper') v = v.toUpperCase();
    else if (opts.caseMode === 'lower') v = v.toLowerCase();
    if (v.length === 0 && !opts.keepEmpty) {
      empties++;
      continue;
    }
    if (opts.dedupe) {
      if (seen.has(v)) {
        duplicates++;
        continue;
      }
      seen.add(v);
    }
    values.push(v);
  }

  if (opts.sort === 'asc') values.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  else if (opts.sort === 'desc') values.sort((a, b) => b.localeCompare(a, undefined, { sensitivity: 'base' }));
  else if (opts.sort === 'numeric' || opts.sort === 'numeric-desc') {
    const dir = opts.sort === 'numeric' ? 1 : -1;
    values.sort((a, b) => {
      const na = Number(a);
      const nb = Number(b);
      if (Number.isNaN(na) && Number.isNaN(nb)) return dir * a.localeCompare(b);
      if (Number.isNaN(na)) return 1;
      if (Number.isNaN(nb)) return -1;
      return dir * (na - nb);
    });
  }
  // An empty value left by a final newline is not worth reporting.
  const trailing = raw.length > 0 && raw[raw.length - 1].trim() === '' ? 1 : 0;
  return { values, duplicates, empties: Math.max(0, empties - trailing) };
}

/** Joins items with a separator, optionally putting N items on each line. */
export function joinItems(items: string[], separator: string, perLine = 0): string {
  if (perLine > 0 && !separator.includes('\n')) {
    const lines: string[] = [];
    for (let i = 0; i < items.length; i += perLine) {
      lines.push(items.slice(i, i + perLine).join(separator));
    }
    return lines.join(separator.trimEnd() + '\n');
  }
  return items.join(separator);
}

export function chunk<T>(items: T[], size: number): T[][] {
  if (size <= 0 || items.length <= size) return [items];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
