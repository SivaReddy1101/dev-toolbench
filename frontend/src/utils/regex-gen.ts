// Regex generator: build a pattern from plain-English blocks, or work one out from example values.
import { REGEX_LIBRARY_ENTRIES } from '../tools/regex/regex-library';

export type BlockKind =
  | 'digit'
  | 'letter'
  | 'upper'
  | 'lower'
  | 'alnum'
  | 'word'
  | 'space'
  | 'any'
  | 'text'
  | 'oneOf'
  | 'noneOf'
  | 'choice'
  | 'boundary';

export type RepeatKind = 'once' | 'optional' | 'oneOrMore' | 'zeroOrMore' | 'exactly' | 'between' | 'atLeast';

export interface Repeat {
  kind: RepeatKind;
  min?: number;
  max?: number;
  /** match as few as possible (adds ? after the quantifier) */
  lazy?: boolean;
}

export interface Block {
  id: string;
  kind: BlockKind;
  /** the text for 'text', the characters for 'oneOf' / 'noneOf', comma-separated words for 'choice' */
  value?: string;
  repeat: Repeat;
  /** remember this part as a capture group */
  capture?: boolean;
  /** name of the capture group (optional) */
  name?: string;
}

export type Anchor = 'whole' | 'find' | 'line';

export const BLOCK_KINDS: { value: BlockKind; label: string; needsValue?: string }[] = [
  { value: 'digit', label: 'Digit (0-9)' },
  { value: 'letter', label: 'Letter (a-z, A-Z)' },
  { value: 'upper', label: 'Uppercase letter' },
  { value: 'lower', label: 'Lowercase letter' },
  { value: 'alnum', label: 'Letter or digit' },
  { value: 'word', label: 'Word character (letter, digit, _)' },
  { value: 'space', label: 'Space, tab or line break' },
  { value: 'any', label: 'Any character' },
  { value: 'text', label: 'Exact text', needsValue: 'e.g. INV-' },
  { value: 'oneOf', label: 'One of these characters', needsValue: 'e.g. -/.' },
  { value: 'noneOf', label: 'Any character except', needsValue: 'e.g. ,;' },
  { value: 'choice', label: 'One of these words', needsValue: 'e.g. cat, dog, bird' },
  { value: 'boundary', label: 'Word boundary (start or end of a word)' },
];

export const REPEAT_KINDS: { value: RepeatKind; label: string }[] = [
  { value: 'once', label: 'once' },
  { value: 'optional', label: 'optional (0 or 1)' },
  { value: 'oneOrMore', label: 'one or more' },
  { value: 'zeroOrMore', label: 'zero or more' },
  { value: 'exactly', label: 'exactly N times' },
  { value: 'between', label: 'N to M times' },
  { value: 'atLeast', label: 'at least N times' },
];

let nextId = 1;
export const newBlock = (kind: BlockKind, patch: Partial<Block> = {}): Block => ({
  id: `b${nextId++}`,
  kind,
  repeat: { kind: 'once' },
  ...patch,
});

export const escapeText = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
// a hyphen goes last, where it needs no escaping: [/-]
const escapeClass = (s: string) => s.replace(/-/g, '').replace(/[\\\]^]/g, '\\$&') + (s.includes('-') ? '-' : '');
const uniqueChars = (s: string) => [...new Set([...s])].join('');

const CLASS: Partial<Record<BlockKind, string>> = {
  digit: '\\d',
  letter: '[A-Za-z]',
  upper: '[A-Z]',
  lower: '[a-z]',
  alnum: '[A-Za-z0-9]',
  word: '\\w',
  space: '\\s',
  any: '.',
};

function quantifier(r: Repeat): string {
  const n = Math.max(0, Math.floor(r.min ?? 1));
  const m = Math.max(n, Math.floor(r.max ?? n));
  let q = '';
  switch (r.kind) {
    case 'once':
      return '';
    case 'optional':
      q = '?';
      break;
    case 'oneOrMore':
      q = '+';
      break;
    case 'zeroOrMore':
      q = '*';
      break;
    case 'exactly':
      if (n === 1) return '';
      q = `{${n}}`;
      break;
    case 'between':
      q = n === m ? (n === 1 ? '' : `{${n}}`) : `{${n},${m}}`;
      break;
    case 'atLeast':
      q = n === 0 ? '*' : n === 1 ? '+' : `{${n},}`;
      break;
  }
  return q && r.lazy && !/^\{\d+\}$/.test(q) ? `${q}?` : q;
}

/** The regex for one block, or '' when the block has nothing to match (empty text). */
export function blockSource(b: Block): string {
  let atom: string;
  let single = true; // can the quantifier follow the atom without a group?
  if (CLASS[b.kind]) atom = CLASS[b.kind]!;
  else if (b.kind === 'boundary') return '\\b';
  else if (b.kind === 'text') {
    const v = b.value ?? '';
    if (!v) return '';
    atom = escapeText(v);
    single = [...v].length === 1;
  } else if (b.kind === 'oneOf' || b.kind === 'noneOf') {
    const v = uniqueChars(b.value ?? '');
    if (!v) return '';
    atom = b.kind === 'oneOf' && [...v].length === 1 ? escapeText(v) : `[${b.kind === 'noneOf' ? '^' : ''}${escapeClass(v)}]`;
  } else {
    const words = (b.value ?? '')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    if (!words.length) return '';
    atom = words.length === 1 ? escapeText(words[0]) : `(?:${words.map(escapeText).join('|')})`;
    single = words.length > 1 || [...words[0]].length === 1;
  }
  const q = quantifier(b.repeat);
  if (b.capture) {
    const name = (b.name ?? '').trim().replace(/[^A-Za-z0-9_]/g, '');
    const open = name && /^[A-Za-z_]/.test(name) ? `(?<${name}>` : '(';
    // capture the whole repeated run, which is what people usually mean ("remember the digits")
    return `${open}${single || !q ? atom : `(?:${atom})`}${q})`;
  }
  return q && !single ? `(?:${atom})${q}` : atom + q;
}

export function buildPattern(blocks: Block[], anchor: Anchor = 'whole'): string {
  const body = blocks.map(blockSource).join('');
  return anchor === 'find' ? body : `^${body}$`;
}

export const flagsFor = (anchor: Anchor, ignoreCase: boolean, global = true) =>
  `${global ? 'g' : ''}${ignoreCase ? 'i' : ''}${anchor === 'line' ? 'm' : ''}`;

// ---------- plain-English description ----------

const NOUN: Partial<Record<BlockKind, [string, string]>> = {
  digit: ['digit', 'digits'],
  letter: ['letter', 'letters'],
  upper: ['uppercase letter', 'uppercase letters'],
  lower: ['lowercase letter', 'lowercase letters'],
  alnum: ['letter or digit', 'letters or digits'],
  word: ['word character', 'word characters'],
  space: ['space character', 'space characters'],
  any: ['character', 'characters'],
};

function counted(r: Repeat, one: string, many: string): string {
  const n = Math.max(0, Math.floor(r.min ?? 1));
  const m = Math.max(n, Math.floor(r.max ?? n));
  const lazy = r.lazy && r.kind !== 'once' && r.kind !== 'exactly' ? ' (as few as possible)' : '';
  const a = /^[aeiou]/i.test(one) ? 'an' : 'a';
  switch (r.kind) {
    case 'once':
      return `${a} ${one}`;
    case 'optional':
      return `an optional ${one}`;
    case 'oneOrMore':
      return `one or more ${many}${lazy}`;
    case 'zeroOrMore':
      return `any number of ${many} (or none)${lazy}`;
    case 'exactly':
      return n === 1 ? `${a} ${one}` : `exactly ${n} ${many}`;
    case 'between':
      return n === m ? `exactly ${n} ${n === 1 ? one : many}` : `${n} to ${m} ${many}${lazy}`;
    case 'atLeast':
      return `at least ${n} ${n === 1 ? one : many}${lazy}`;
  }
}

function times(r: Repeat): string {
  const n = Math.max(0, Math.floor(r.min ?? 1));
  const m = Math.max(n, Math.floor(r.max ?? n));
  switch (r.kind) {
    case 'once':
      return '';
    case 'optional':
      return ' (optional)';
    case 'oneOrMore':
      return ', one or more times';
    case 'zeroOrMore':
      return ', any number of times (or not at all)';
    case 'exactly':
      return n === 1 ? '' : `, exactly ${n} times`;
    case 'between':
      return n === m ? `, exactly ${n} times` : `, ${n} to ${m} times`;
    case 'atLeast':
      return `, at least ${n} times`;
  }
}

const quoted = (s: string) => `“${s.replace(/ /g, '␣')}”`;

export function describeBlock(b: Block): string {
  let s: string;
  const noun = NOUN[b.kind];
  if (noun) s = counted(b.repeat, noun[0], noun[1]);
  else if (b.kind === 'boundary') s = 'a word boundary';
  else if (b.kind === 'text') s = b.value ? `the text ${quoted(b.value)}${times(b.repeat)}` : '(empty text, ignored)';
  else if (b.kind === 'oneOf')
    s = b.value ? `${counted(b.repeat, 'character', 'characters')} from ${[...uniqueChars(b.value)].map(quoted).join(' ')}` : '(no characters given, ignored)';
  else if (b.kind === 'noneOf')
    s = b.value ? `${counted(b.repeat, 'character', 'characters')} other than ${[...uniqueChars(b.value)].map(quoted).join(' ')}` : '(no characters given, ignored)';
  else {
    const words = (b.value ?? '').split(',').map((w) => w.trim()).filter(Boolean);
    s = words.length ? `one of ${words.map(quoted).join(', ')}${times(b.repeat)}` : '(no words given, ignored)';
  }
  if (b.capture) s += b.name?.trim() ? `, remembered as “${b.name.trim()}”` : ', remembered as a group';
  return s;
}

export function describe(blocks: Block[], anchor: Anchor): string[] {
  const lines = blocks.map(describeBlock);
  if (anchor === 'whole') return ['The whole text must be:', ...lines, 'and nothing else.'];
  if (anchor === 'line') return ['A whole line must be:', ...lines, 'and nothing else on that line.'];
  return ['Finds, anywhere in the text:', ...lines];
}

// ---------- code snippets ----------

export function snippets(pattern: string, flags: string): { lang: string; code: string }[] {
  const py = pattern.replace(/\(\?<([A-Za-z_]\w*)>/g, '(?P<$1>');
  const javaStr = pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const i = flags.includes('i');
  const m = flags.includes('m');
  const pyFlags = [i && 're.IGNORECASE', m && 're.MULTILINE'].filter(Boolean).join(' | ');
  const javaFlags = [i && 'Pattern.CASE_INSENSITIVE', m && 'Pattern.MULTILINE'].filter(Boolean).join(' | ');
  const csFlags = [i && 'RegexOptions.IgnoreCase', m && 'RegexOptions.Multiline'].filter(Boolean).join(' | ');
  const goFlags = `${i ? 'i' : ''}${m ? 'm' : ''}`;
  // a / inside /.../ must be escaped; the builder already escapes it, patterns typed elsewhere may not
  const slashed = pattern.replace(/\\.|\//g, (t) => (t === '/' ? '\\/' : t));
  return [
    { lang: 'JavaScript', code: `const re = /${slashed}/${flags};\nconst matches = text.match(re);` },
    { lang: 'Python', code: `import re\n\npattern = re.compile(r${py.includes('"') ? `'${py}'` : `"${py}"`}${pyFlags ? `, ${pyFlags}` : ''})\nmatches = pattern.findall(text)` },
    { lang: 'Java', code: `Pattern pattern = Pattern.compile("${javaStr}"${javaFlags ? `, ${javaFlags}` : ''});\nMatcher matcher = pattern.matcher(text);` },
    { lang: 'C#', code: `var regex = new Regex(@"${pattern.replace(/"/g, '""')}"${csFlags ? `, ${csFlags}` : ''});\nvar matches = regex.Matches(text);` },
    { lang: 'PHP', code: `preg_match_all('/${slashed.replace(/'/g, "\\'")}/${flags.replace('g', '')}', $text, $matches);` },
    { lang: 'Go', code: `re := regexp.MustCompile(\`${goFlags ? `(?${goFlags})` : ''}${py}\`)\nmatches := re.FindAllString(text, -1)` },
  ];
}

// ---------- from examples ----------

type Cls = 'd' | 'l' | 'u' | 's' | 'p';
interface Tok {
  cls: string;
  text: string;
}

const clsOf = (c: string): Cls => (/\d/.test(c) ? 'd' : /[a-z]/.test(c) ? 'l' : /[A-Z]/.test(c) ? 'u' : /\s/.test(c) ? 's' : 'p');

type Level = 'strict' | 'balanced' | 'loose';

function tokenize(s: string, level: Level): Tok[] {
  const map = (c: Cls) => (level === 'strict' ? c : level === 'balanced' ? (c === 'l' || c === 'u' ? 'a' : c) : c === 'l' || c === 'u' || c === 'd' ? 'w' : c);
  const out: Tok[] = [];
  for (const ch of s) {
    const c = map(clsOf(ch));
    const last = out[out.length - 1];
    if (last && last.cls === c && c !== 'p') last.text += ch;
    else out.push({ cls: c, text: ch });
  }
  return out;
}

function blocksForGroup(group: Tok[][], level: Level, totalExamples: number): Block[] {
  const blocks: Block[] = [];
  for (let i = 0; i < group[0].length; i++) {
    const texts = group.map((t) => t[i].text);
    const cls = group[0][i].cls;
    const lens = texts.map((t) => [...t].length);
    const min = Math.min(...lens);
    const max = Math.max(...lens);
    const same = texts.every((t) => t === texts[0]);
    const repeat: Repeat =
      level === 'loose'
        ? { kind: min === max && min === 1 && cls !== 'w' && cls !== 's' ? 'once' : 'oneOrMore' }
        : min === max
          ? min === 1
            ? { kind: 'once' }
            : { kind: 'exactly', min }
          : { kind: 'between', min, max };
    if (cls === 'p') {
      const chars = uniqueChars(texts.join(''));
      blocks.push(newBlock(chars.length === 1 ? 'text' : 'oneOf', { value: chars }));
    } else if (same && group.length > 1 && totalExamples > 1 && level !== 'loose' && (cls !== 'd' || level === 'strict') && cls !== 's') {
      blocks.push(newBlock('text', { value: texts[0] }));
    } else if (cls === 's') {
      blocks.push(newBlock(texts.every((t) => /^ +$/.test(t)) && level !== 'loose' ? 'text' : 'space', { value: texts.every((t) => /^ +$/.test(t)) ? ' ' : undefined, repeat }));
    } else {
      const all = texts.join('');
      const kind: BlockKind =
        cls === 'd' ? 'digit' : cls === 'u' ? 'upper' : cls === 'l' ? 'lower' : cls === 'w' ? (/^\d+$/.test(all) ? 'digit' : 'alnum') : /^[a-z]+$/.test(all) ? 'lower' : /^[A-Z]+$/.test(all) ? 'upper' : 'letter';
      blocks.push(newBlock(kind, { repeat }));
    }
  }
  // join neighbouring plain text pieces: "INV" + "-" → "INV-"
  const merged: Block[] = [];
  for (const b of blocks) {
    const last = merged[merged.length - 1];
    if (b.kind === 'text' && b.repeat.kind === 'once' && last?.kind === 'text' && last.repeat.kind === 'once') last.value += b.value ?? '';
    else merged.push(b);
  }
  return merged;
}

export interface Candidate {
  id: string;
  label: string;
  note: string;
  /** the pattern without anchors */
  body: string;
  flags: string;
  /** editable in the builder (single structure) */
  blocks?: Block[];
  matched: boolean[];
  rejected: boolean[];
  ok: boolean;
}

const fullMatch = (body: string, flags: string) => {
  try {
    const re = new RegExp(`^(?:${body})$`, flags.replace(/[gmy]/g, ''));
    return (s: string) => re.test(s);
  } catch {
    return () => false;
  }
};

/** Work out patterns that match every example in `yes` and none in `no`, from most to least recommended. */
export function inferFromExamples(yes: string[], no: string[] = [], ignoreCase = false): Candidate[] {
  const pos = [...new Set(yes.filter((s) => s.length))];
  const neg = [...new Set(no.filter((s) => s.length))];
  if (!pos.length) return [];
  const flags = ignoreCase ? 'i' : '';
  const raw: Omit<Candidate, 'matched' | 'rejected' | 'ok'>[] = [];

  for (const e of REGEX_LIBRARY_ENTRIES) {
    const body = e.pattern.replace(/^\^/, '').replace(/\$$/, '');
    const test = fullMatch(body, e.flags + flags);
    if (pos.every(test)) raw.push({ id: `lib-${e.id}`, label: e.name, note: `A common pattern: ${e.description}`, body, flags: [...new Set(e.flags + flags)].join('') });
  }

  const levels: [Level, string, string][] = [
    ['balanced', 'Same shape', 'Letters, digits and punctuation in the same order as your examples, lengths within the range you gave.'],
    ['strict', 'Strict', 'Keeps text that is identical in every example and the exact upper/lower case and lengths.'],
    ['loose', 'Loose', 'Same order of parts, but any length for each part.'],
  ];
  for (const [level, label, note] of levels) {
    const groups = new Map<string, Tok[][]>();
    for (const s of pos) {
      const toks = tokenize(s, level);
      const key = toks.map((t) => t.cls).join(' ');
      groups.set(key, [...(groups.get(key) ?? []), toks]);
    }
    if (groups.size > 4) continue;
    const parts = [...groups.values()].map((g) => blocksForGroup(g, level, pos.length));
    const bodies = [...new Set(parts.map((bl) => bl.map(blockSource).join('')))];
    const body = bodies.length === 1 ? bodies[0] : `(?:${bodies.join('|')})`;
    raw.push({
      id: level,
      label: groups.size > 1 ? `${label} (${groups.size} shapes)` : label,
      note: groups.size > 1 ? `${note} Your examples have ${groups.size} different shapes, so each gets its own alternative.` : note,
      body,
      flags,
      blocks: bodies.length === 1 ? parts[0] : undefined,
    });
  }

  const exact = [...pos].sort((a, b) => b.length - a.length).map(escapeText);
  raw.push({
    id: 'exact',
    label: 'Only these values',
    note: 'Matches exactly the examples you gave and nothing else.',
    body: exact.length === 1 ? exact[0] : `(?:${exact.join('|')})`,
    flags,
    blocks: pos.length === 1 ? [newBlock('text', { value: pos[0] })] : [newBlock('choice', { value: pos.join(', ') })].filter(() => pos.every((p) => !p.includes(',') && p.trim() === p)),
  });

  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const c of raw) {
    if (seen.has(c.body + '/' + c.flags)) continue;
    seen.add(c.body + '/' + c.flags);
    const test = fullMatch(c.body, c.flags);
    const matched = pos.map(test);
    const rejected = neg.map((s) => !test(s));
    out.push({ ...c, blocks: c.blocks?.length ? c.blocks : undefined, matched, rejected, ok: matched.every(Boolean) && rejected.every(Boolean) });
  }
  // working candidates first, keeping the order above (common patterns, then same shape, strict, loose, exact list)
  return [...out.filter((c) => c.ok), ...out.filter((c) => !c.ok)];
}

/** Matches of `re` in `text` for highlighting; stops at `limit` and skips empty matches. */
export function findMatches(pattern: string, flags: string, text: string, limit = 500) {
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e), matches: [] as RegExpMatchArray[] };
  }
  const matches: RegExpMatchArray[] = [];
  for (const m of text.matchAll(re)) {
    if (m[0] === '') continue;
    matches.push(m);
    if (matches.length >= limit) break;
  }
  return { error: null, matches };
}
