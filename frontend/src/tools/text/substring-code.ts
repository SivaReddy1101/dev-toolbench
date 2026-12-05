import type { TextToolDefinition, ToolOptionValues } from '../types';

const q = (s: string) => JSON.stringify(s);

/** Code that extracts characters [start, end) (0-based) in many languages. */
export function substringCode(start: number, end: number, varName = 'text'): [string, string][] {
  const len = end - start;
  const v = varName;
  return [
    ['JavaScript / TypeScript', `${v}.slice(${start}, ${end})        // or ${v}.substring(${start}, ${end})`],
    ['Python', `${v}[${start}:${end}]`],
    ['C#', `${v}.Substring(${start}, ${len})      // or ${v}[${start}..${end}]`],
    ['Java / Kotlin', `${v}.substring(${start}, ${end})`],
    ['Go', `${v}[${start}:${end}]   // bytes; use []rune(${v})[${start}:${end}] for non-ASCII`],
    ['PHP', `mb_substr($${v}, ${start}, ${len})`],
    ['Ruby', `${v}[${start}, ${len}]`],
    ['Rust', `&${v}[${start}..${end}]   // byte offsets; use .chars().skip(${start}).take(${len}) for non-ASCII`],
    ['Swift', `String(${v}.dropFirst(${start}).prefix(${len}))`],
    ['SQL (1-based)', `SUBSTRING(${v}, ${start + 1}, ${len})`],
    ['Excel / Sheets (1-based)', `=MID(A1, ${start + 1}, ${len})`],
    ['Bash', `\${${v}:${start}:${len}}`],
    ['PowerShell', `$${v}.Substring(${start}, ${len})`],
  ];
}

const tool: TextToolDefinition = {
  id: 'substring-code',
  name: 'Substring Code Generator',
  category: 'Code Generation',
  description:
    'Pick part of a text by position, by length, or between two markers, see exactly which characters and positions you got, and get the matching code in JavaScript, Python, C#, Java, Go, PHP, Ruby, Rust, Swift, SQL, Excel, Bash and PowerShell.',
  keywords: ['Substring Picker & Code Generator (slice, Substring, MID)', 'substring', 'slice', 'substr', 'mid excel', 'string index', 'extract text between', 'character position', 'substring code generator'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'INV-2026-000123-GB',
  options: [
    {
      id: 'mode',
      label: 'Pick by',
      type: 'select',
      defaultValue: 'range',
      choices: [
        { value: 'range', label: 'Start and end position' },
        { value: 'length', label: 'Start position and length' },
        { value: 'between', label: 'Text between two markers' },
        { value: 'last', label: 'Last N characters' },
      ],
    },
    { id: 'start', label: 'Start (0 = first character)', type: 'number', defaultValue: 4, min: -100000, max: 100000 },
    { id: 'end', label: 'End (not included) / length / N', type: 'number', defaultValue: 8, min: 0, max: 100000 },
    { id: 'after', label: 'Starts after (between mode)', type: 'text', defaultValue: '-' },
    { id: 'before', label: 'Ends before (between mode)', type: 'text', defaultValue: '-' },
    { id: 'varName', label: 'Variable name in code', type: 'text', defaultValue: 'text' },
  ],
  examples: [
    { label: 'Year from an invoice no.', input: 'INV-2026-000123-GB', options: { mode: 'range', start: 4, end: 8 } },
    { label: 'Between markers', input: 'user=alice; role=admin; team=ops', options: { mode: 'between', after: 'role=', before: ';' } },
    { label: 'Last 4 digits', input: '4111111111111111', options: { mode: 'last', end: 4 } },
  ],
  run(input: string, o: ToolOptionValues) {
    if (!input) return { output: '' };
    const text = input.replace(/\r?\n$/, '');
    const chars = [...text];
    const n = chars.length;
    let start = Math.trunc(Number(o.start) || 0);
    let end: number;
    const mode = String(o.mode ?? 'range');
    if (mode === 'between') {
      const after = String(o.after ?? '');
      const before = String(o.before ?? '');
      const a = after ? text.indexOf(after) : 0;
      if (a < 0) return { output: '', error: `“${after}” is not in the text.` };
      const s = a + after.length;
      const b = before ? text.indexOf(before, s) : text.length;
      if (b < 0) return { output: '', error: `“${before}” does not appear after “${after}”.` };
      start = [...text.slice(0, s)].length;
      end = start + [...text.slice(s, b)].length;
    } else if (mode === 'last') {
      end = n;
      start = Math.max(0, n - Math.max(0, Math.trunc(Number(o.end) || 0)));
    } else {
      if (start < 0) start = Math.max(0, n + start);
      end = mode === 'length' ? start + Math.max(0, Math.trunc(Number(o.end) || 0)) : Math.trunc(Number(o.end) || 0);
    }
    start = Math.min(Math.max(0, start), n);
    end = Math.min(Math.max(start, end), n);
    const picked = chars.slice(start, end).join('');

    const ruler = chars.map((_, i) => String(i % 10)).join('');
    const marker = ' '.repeat(start) + '^'.repeat(Math.max(1, end - start));
    const code = substringCode(start, end, String(o.varName || 'text'));
    const width = Math.max(...code.map(([l]) => l.length));
    const nonAscii = /[^\x20-\x7e]/.test(text);
    return {
      output: [
        `Result     ${q(picked)}`,
        `Position   ${start} to ${end} (not included) · ${end - start} character${end - start === 1 ? '' : 's'} · text length ${n}`,
        '',
        `           ${text}`,
        `           ${marker}`,
        `           ${ruler}`,
        '',
        ...code.map(([lang, c]) => `${lang.padEnd(width)}  ${c}`),
        ...(nonAscii ? ['', 'Note: the text has non-ASCII characters. Positions here count characters; Go, Rust and C bytes may differ.'] : []),
      ].join('\n'),
      info: `${end - start} characters`,
    };
  },
};

export default tool;
