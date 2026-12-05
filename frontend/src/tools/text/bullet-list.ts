import type { TextToolDefinition, ToolOptionValues } from '../types';

/** Bullets and number styles. Numbered styles are functions of the item index (1-based). */
const STYLES: Record<string, { label: string; marks: ((n: number) => string)[] }> = {};

const roman = (n: number): string => {
  const map: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
  let out = '';
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
};
const letters = (n: number): string => {
  let s = '';
  while (n > 0) { n--; s = String.fromCharCode(97 + (n % 26)) + s; n = Math.floor(n / 26); }
  return s;
};

const fixed = (...chars: string[]) => chars.map((c) => () => c);
STYLES.dot = { label: '•  ◦  ▪  (nested levels)', marks: fixed('•', '◦', '▪') };
STYLES.circle = { label: '●  ○', marks: fixed('●', '○') };
STYLES.square = { label: '■  □  ▪', marks: fixed('■', '□', '▪') };
STYLES.arrow = { label: '➤  ▸  →', marks: fixed('➤', '▸', '→') };
STYLES.triangle = { label: '‣  ▹', marks: fixed('‣', '▹') };
STYLES.check = { label: '✓ check marks', marks: fixed('✓') };
STYLES.box = { label: '☐ empty checkboxes', marks: fixed('☐') };
STYLES.done = { label: '☑ ticked checkboxes', marks: fixed('☑') };
STYLES.star = { label: '★  ☆', marks: fixed('★', '☆') };
STYLES.dash = { label: '–  (en dash)', marks: fixed('–') };
STYLES.hyphen = { label: '-  (Markdown list)', marks: fixed('-') };
STYLES.asterisk = { label: '*  (Markdown list)', marks: fixed('*') };
STYLES.mdTask = { label: '- [ ]  (Markdown task list)', marks: fixed('- [ ]') };
STYLES.num = { label: '1.  a.  i.  (outline)', marks: [(n) => `${n}.`, (n) => `${letters(n)}.`, (n) => `${roman(n)}.`] };
STYLES.numParen = { label: '1)  a)  i)', marks: [(n) => `${n})`, (n) => `${letters(n)})`, (n) => `${roman(n)})`] };
STYLES.numBracket = { label: '(1)  (a)  (i)', marks: [(n) => `(${n})`, (n) => `(${letters(n)})`, (n) => `(${roman(n)})`] };
STYLES.upper = { label: 'A.  B.  C.', marks: [(n) => `${letters(n).toUpperCase()}.`] };
STYLES.roman = { label: 'I.  II.  III.', marks: [(n) => `${roman(n).toUpperCase()}.`] };
STYLES.decimal = { label: '1.  1.1  1.1.1  (legal)', marks: [] };
STYLES.html = { label: 'HTML <ul><li>', marks: [] };
STYLES.htmlOl = { label: 'HTML <ol><li>', marks: [] };

/** Bullets / numbers we recognise at the start of a line, so they can be replaced or removed. */
const EXISTING = /^(?:[-*+•◦▪▫‣⁃●○■□◆◇➤➢►▸▹→✓✔☐☑☒★☆–—]\s*(?:\[[ xX]\]\s*)?|\(?(?:\d+(?:\.\d+)*|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)]\s+|\(\d+\)\s+|\([a-z]\)\s+)/;

function indentLevel(line: string, tabSize: number): number {
  const lead = line.match(/^[ \t]*/)![0];
  const width = [...lead].reduce((w, c) => w + (c === '\t' ? tabSize : 1), 0);
  return Math.floor(width / tabSize);
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function makeList(input: string, style: string, opts: { start: number; indent: number; keepBlank: boolean; remove: boolean }): string {
  const lines = input.split(/\r?\n/);
  const items = lines.map((raw) => ({
    raw,
    blank: raw.trim() === '',
    level: indentLevel(raw, opts.indent),
    text: raw.trim().replace(EXISTING, '').trim(),
  }));

  if (opts.remove) return items.filter((i) => opts.keepBlank || !i.blank).map((i) => (i.blank ? '' : i.text)).join('\n');

  if (style === 'html' || style === 'htmlOl') {
    const tag = style === 'html' ? 'ul' : 'ol';
    const out: string[] = [];
    let depth = -1;
    for (const it of items.filter((i) => !i.blank)) {
      while (depth < it.level) { out.push(`${'  '.repeat(depth + 1)}<${tag}>`); depth++; }
      while (depth > it.level) { out.push(`${'  '.repeat(depth)}</${tag}>`); depth--; }
      out.push(`${'  '.repeat(depth + 1)}<li>${escapeHtml(it.text)}</li>`);
    }
    while (depth >= 0) { out.push(`${'  '.repeat(depth)}</${tag}>`); depth--; }
    return out.join('\n');
  }

  const counters: number[] = [];
  const out: string[] = [];
  for (const it of items) {
    if (it.blank) {
      if (opts.keepBlank) out.push('');
      continue;
    }
    counters.length = it.level + 1;
    counters[it.level] = (counters[it.level] ?? (it.level === 0 ? opts.start - 1 : 0)) + 1;
    for (let i = 0; i < it.level; i++) counters[i] ??= 1;
    let mark: string;
    if (style === 'decimal') mark = counters.slice(0, it.level + 1).join('.') + (it.level === 0 ? '.' : '');
    else {
      const marks = STYLES[style]?.marks ?? STYLES.dot.marks;
      mark = marks[it.level % marks.length](counters[it.level]);
    }
    out.push(`${' '.repeat(it.level * opts.indent)}${mark} ${it.text}`);
  }
  return out.join('\n');
}

const tool: TextToolDefinition = {
  id: 'bullet-list',
  name: 'Bullet & Numbered List Generator',
  category: 'Characters & Symbols',
  description:
    'Turn lines into a bulleted or numbered list (•, ◦, ▪, ✓, ☐, →, 1., a), (i), 1.1, Markdown, HTML <ul>). Indented lines become sub-points. Can also change one bullet style to another or remove bullets and numbers.',
  keywords: ['Bullet Points & Numbered Lists (• 1. a. i.)', 'bullet points', 'bullet list', 'numbered list', 'dots', 'add bullets', 'remove bullets', 'checkbox list', 'outline numbering', 'markdown list', 'ul li'],
  kind: 'text',
  inputPlaceholder: 'Buy milk\nPay bills\n  Electricity\n  Phone\nCall mum',
  options: [
    { id: 'style', label: 'Style', type: 'select', defaultValue: 'dot', choices: Object.entries(STYLES).map(([value, s]) => ({ value, label: s.label })) },
    { id: 'remove', label: 'Remove bullets & numbers instead', type: 'boolean', defaultValue: false },
    { id: 'start', label: 'Start numbering at', type: 'number', defaultValue: 1, min: 0, max: 100000 },
    { id: 'indent', label: 'Spaces per level', type: 'number', defaultValue: 2, min: 1, max: 8 },
    { id: 'keepBlank', label: 'Keep blank lines', type: 'boolean', defaultValue: false },
  ],
  examples: [
    { label: 'Shopping list', input: 'Buy milk\nPay bills\n  Electricity\n  Phone\n    Mobile\nCall mum' },
    { label: 'Re-bullet', input: '- first\n- second\n  * nested\n- third', options: { style: 'num' } },
    { label: 'Strip numbers', input: '1. Alpha\n2. Beta\n3) Gamma\n• Delta', options: { remove: true } },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const output = makeList(input, String(options.style ?? 'dot'), {
      start: Math.max(0, Math.floor(Number(options.start) || 1)),
      indent: Math.max(1, Math.floor(Number(options.indent) || 2)),
      keepBlank: Boolean(options.keepBlank),
      remove: Boolean(options.remove),
    });
    return { output };
  },
};

export default tool;
