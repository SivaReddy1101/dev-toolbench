/**
 * Turns a text tool's plain-text output into structured data for a richer view
 * (fields with copy buttons, cards, tables, lists, command sheets). The plain text
 * stays the source of truth: Copy and Save still use it, and "Plain text" shows it.
 */

export type Tone = 'success' | 'info' | 'warn' | 'danger' | undefined;

export interface Field {
  label: string;
  value: string;
}

export interface FieldSection {
  title?: string;
  fields: Field[];
  notes: string[];
}

export interface Card {
  title: string;
  tone: Tone;
  fields: Field[];
  notes: string[];
}

export interface TableData {
  /** Label/value lines above the table (e.g. "Workload: …"). */
  intro: FieldSection[];
  columns: string[];
  rows: string[][];
  /** Lines after the table. */
  notes: string[];
}

export interface CommandSection {
  title?: string;
  commands: { command: string; description: string }[];
}

export type ResultViewKind = 'fields' | 'cards' | 'table' | 'list' | 'commands';

export interface ResultViewConfig {
  kind: ResultViewKind;
  /** table: column names when the output has no header line. */
  columns?: string[];
  /** table: colour a row (e.g. HTTP 4xx amber, 5xx red). */
  tone?: (row: string[]) => Tone;
  /** table/cards/commands: show a filter box from this many rows (default 10). */
  searchFrom?: number;
  /** Example searches shown in the filter box. */
  searchHint?: string;
}

const SECTION_DASHES = /^\s*[-=─]{2,}\s*(.+?)\s*[-=─]{2,}\s*$/;
const SECTION_COLON = /^\s*([^:\s][^:]{0,48}?):\s*$/;
const COLON_PAIR = /^\s*([^:\s](?:[^:]|:(?!\s)){0,44}?):\s+(\S.*)$/;
const SPACE_PAIR = /^\s*(\S(?:.{0,44}?\S)?)\s{2,}(\S.*)$/;
const EQUALS_PAIR = /^\s*(\S.*?\S)\s{2,}=\s+(\S.*)$|^\s*(\S.*?\S)\s+=\s{2,}(\S.*)$/;
const RULE = /^\s*[-─=|+\s]{8,}\s*$/;

/** One "label: value" / "label   value" line, or null. */
export function parsePair(line: string): Field | null {
  if (RULE.test(line)) return null;
  const eq = EQUALS_PAIR.exec(line);
  if (eq) return { label: (eq[1] ?? eq[3]).trim(), value: (eq[2] ?? eq[4]).trim() };
  const c = COLON_PAIR.exec(line);
  // "https://x" is a value, not a label "https"
  if (c && !/\/\/$/.test(c[1]) && !c[2].startsWith('//')) return { label: c[1].trim(), value: c[2].trim() };
  const s = SPACE_PAIR.exec(line);
  if (s) return { label: s[1].trim().replace(/:$/, ''), value: s[2].trim() };
  return null;
}

export function parseFields(text: string): FieldSection[] {
  const sections: FieldSection[] = [];
  let cur: FieldSection = { fields: [], notes: [] };
  const flush = () => {
    if (cur.fields.length || cur.notes.length || cur.title) sections.push(cur);
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim() || RULE.test(line)) continue;
    const dash = SECTION_DASHES.exec(line);
    const colon = !dash && SECTION_COLON.exec(line);
    if (dash || colon) {
      flush();
      cur = { title: (dash ? dash[1] : (colon as RegExpExecArray)[1]).trim(), fields: [], notes: [] };
      continue;
    }
    const p = parsePair(line);
    if (p) cur.fields.push(p);
    else cur.notes.push(line.trim());
  }
  flush();
  return sections;
}

function toneOf(title: string): Tone {
  if (/^\s*[✓✔]/.test(title)) return 'success';
  if (/^\s*[✗✘×✕]/.test(title)) return 'danger';
  if (/^\s*[!⚠]/.test(title)) return 'warn';
  return undefined;
}

/** Blocks separated by blank lines; the first line is the card title. */
export function parseCards(text: string): Card[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.split(/\r?\n/).filter((l) => l.trim()))
    .filter((b) => b.length)
    .map((lines) => {
      const [first, ...rest] = lines;
      const fields: Field[] = [];
      const notes: string[] = [];
      for (const l of rest) {
        const p = parsePair(l);
        if (p) fields.push(p);
        else notes.push(l.trim());
      }
      return { title: first.trim().replace(/^[✓✔✗✘×✕]\s*/, ''), tone: toneOf(first), fields, notes };
    });
}

/** Split a table row: by 2+ spaces when that gives the right count, else by the header's column positions. */
function splitRow(line: string, starts: number[], count: number): string[] {
  const bySpaces = line.trim().split(/\s{2,}/);
  if (bySpaces.length === count) return bySpaces;
  if (starts.length === count) {
    return starts.map((s, i) => line.slice(i === 0 ? 0 : s, starts[i + 1] ?? undefined).trim());
  }
  if (bySpaces.length > count) return [...bySpaces.slice(0, count - 1), bySpaces.slice(count - 1).join('  ')];
  return [...bySpaces, ...Array(count - bySpaces.length).fill('')];
}

export function parseTable(text: string, columns?: string[]): TableData | null {
  const lines = text.split(/\r?\n/);
  let headerIdx = -1;
  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].trim() && RULE.test(lines[i + 1]) && !RULE.test(lines[i])) {
      headerIdx = i;
      break;
    }
  }
  let header: string[];
  let starts: number[] = [];
  let bodyStart: number;
  let intro: FieldSection[] = [];
  if (columns) {
    header = columns;
    // the table is the last block of the output
    const blocks = text.split(/\r?\n\s*\r?\n/);
    const last = blocks.pop() ?? '';
    intro = blocks.length ? parseFields(blocks.join('\n')) : [];
    const rows = last.split(/\r?\n/).filter((l) => l.trim() && !RULE.test(l));
    return { intro, columns: header, rows: rows.map((r) => splitRow(r, [], header.length)), notes: [] };
  }
  if (headerIdx === -1) {
    // no rule line: take the first line of the last block as the header
    const blocks = text.replace(/\s+$/, '').split(/\r?\n\s*\r?\n/);
    const last = (blocks.pop() ?? '').split(/\r?\n/).filter((l) => l.trim());
    if (last.length < 2) return null;
    intro = blocks.length ? parseFields(blocks.join('\n')) : [];
    const h = last[0];
    header = h.trim().split(/\s{2,}/);
    starts = [...h.matchAll(/(?:^|\s{2,})(\S)/g)].map((m) => (m.index ?? 0) + m[0].length - 1);
    return { intro, columns: header, rows: last.slice(1).map((r) => splitRow(r, starts, header.length)), notes: [] };
  }
  const h = lines[headerIdx];
  header = h.trim().split(/\s{2,}/);
  starts = [...h.matchAll(/(?:^|\s{2,})(\S)/g)].map((m) => (m.index ?? 0) + m[0].length - 1);
  const before = lines.slice(0, headerIdx).join('\n');
  intro = before.trim() ? parseFields(before) : [];
  bodyStart = headerIdx + 2;
  const rows: string[][] = [];
  const notes: string[] = [];
  let ended = false;
  for (const l of lines.slice(bodyStart)) {
    if (!l.trim()) {
      if (rows.length) ended = true;
      continue;
    }
    if (RULE.test(l)) continue;
    if (ended) notes.push(l.trim());
    else rows.push(splitRow(l, starts, header.length));
  }
  return { intro, columns: header, rows, notes };
}

export function parseList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** "# Section" lines and "command   # what it does" lines. */
export function parseCommands(text: string): CommandSection[] {
  const sections: CommandSection[] = [];
  let cur: CommandSection = { commands: [] };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const head = /^#\s+(.+)$/.exec(line);
    if (head) {
      if (cur.commands.length || cur.title) sections.push(cur);
      cur = { title: head[1], commands: [] };
      continue;
    }
    const m = /^(.*?\S)\s+#\s+(.+)$/.exec(line);
    cur.commands.push(m ? { command: m[1], description: m[2] } : { command: line, description: '' });
  }
  if (cur.commands.length || cur.title) sections.push(cur);
  return sections;
}

/** Text-search helper shared by the views. */
export const rowMatches = (cells: string[], q: string) => {
  if (!q) return true;
  const hay = cells.join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((t) => hay.includes(t));
};

export const httpStatusTone = (row: string[]): Tone => {
  const c = row[0]?.trim()[0];
  return c === '2' ? 'success' : c === '3' ? 'info' : c === '4' ? 'warn' : c === '5' ? 'danger' : undefined;
};
