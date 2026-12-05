import type { TextToolDefinition, ToolOptionValues } from '../types';
import { NOTATIONS, allNotations, charCategory, decodeAny, encodeText, type NotationId } from '../../utils/unicode-notation';
import { SYMBOL_NAME } from '../../data/symbols';

const MAX_CHARS = 60;

function explain(text: string): string {
  const seen = new Set<string>();
  const blocks: string[] = [];
  for (const ch of text) {
    if (seen.has(ch) || ch === '\n' || ch === '\r') continue;
    seen.add(ch);
    if (seen.size > MAX_CHARS) {
      blocks.push(`… only the first ${MAX_CHARS} different characters are listed.`);
      break;
    }
    const shown = /\p{C}|\p{Z}/u.test(ch) ? `(${charCategory(ch).toLowerCase()})` : ch;
    const name = SYMBOL_NAME.get(ch);
    const head = `${shown}   ${name ? `${name} · ` : ''}${charCategory(ch)}`;
    const rows = allNotations(ch).map(({ notation, value }) => `  ${notation.label.padEnd(22)} ${value}`);
    blocks.push([head, ...rows].join('\n'));
  }
  return blocks.join('\n\n');
}

const tool: TextToolDefinition = {
  id: 'unicode-converter',
  name: 'Unicode Character Converter',
  category: 'Characters & Symbols',
  description:
    'Type or paste a character to see it in every notation: Unicode U+0026, HTML &amp; &#38; &#x26;, CSS \\26, JavaScript \\u0026, Python, Java/C#, URL %26, UTF-8/UTF-16/UTF-32 bytes. Or paste any of those notations, mixed, to get the characters back.',
  keywords: ['Unicode Character Converter (& → &amp; \\u0026 %26 U+0026…)', 
    'unicode converter', 'unicode to text', 'text to unicode', 'html entity', 'ampersand', 'code point', 'u+',
    'utf-8 bytes', 'utf-16', 'escape sequence', 'character code', 'decode \\u', '&amp;', 'percent encoding', 'char code',
  ],
  kind: 'text',
  resultView: { kind: 'cards' },
  inputMode: 'compact',
  inputPlaceholder: 'Type a character such as & • é ₹ 😀 — or paste &amp; \\u2022 %E2%82%B9 U+1F600',
  options: [
    {
      id: 'mode',
      label: 'What to do',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Automatic (decode if escapes found, else explain)' },
        { value: 'explain', label: 'Show every notation for each character' },
        { value: 'decode', label: 'Notations → text' },
        { value: 'encode', label: 'Text → one notation' },
      ],
    },
    {
      id: 'target', showWhen: { option: 'mode', is: ['encode'] },
      label: 'Notation',
      type: 'select',
      defaultValue: 'html-named',
      choices: NOTATIONS.map((n) => ({ value: n.id, label: `${n.label} — ${n.where}` })),
    },
    { id: 'keepAscii', showWhen: { option: 'mode', is: ['encode'] }, label: 'Keep plain letters and digits as they are', type: 'boolean', defaultValue: true },
    { id: 'css', showWhen: { option: 'mode', not: ['encode'] }, label: 'Also read CSS escapes (\\26)', type: 'boolean', defaultValue: false },
  ],
  examples: [
    { label: '& and friends', input: '& < > " \' © ™ • → €' },
    { label: 'Decode mixed', input: 'Fish &amp; Chips \\u2022 caf\\u00e9 %E2%82%B9100 U+1F600 &#x2713; &hellip;' },
    { label: 'Emoji', input: '😀👍🏽' },
    { label: 'Encode as HTML', input: 'Café – “quoted” • £5', options: { mode: 'encode', target: 'html-named' } },
  ],
  reference: [
    {
      title: 'Why one character has so many forms',
      columns: ['Form', 'Example for &', 'Meaning'],
      rows: [
        ['Code point', 'U+0026', 'The character’s number in Unicode, written in hex. Every other form is derived from it.'],
        ['HTML', '&amp;  &#38;  &#x26;', 'Name, decimal number or hex number between & and ;'],
        ['JavaScript / JSON / Java / C#', '\\u0026', '4 hex digits of the UTF-16 unit. Emoji need two: 😀 = \\uD83D\\uDE00'],
        ['ES6 / Rust / Swift', '\\u{26}', 'Code point in braces; works for emoji directly'],
        ['Python', '\\x26  \\u0026  \\U0001F600', '2, 4 or 8 hex digits'],
        ['CSS', '\\26', 'Backslash + hex; add a space if a hex letter follows'],
        ['URL', '%26', 'The UTF-8 bytes, each as %XX'],
        ['UTF-8', '26', '1–4 bytes per character; ASCII stays 1 byte (é = C3 A9, € = E2 82 AC)'],
        ['UTF-16', '0026', '2 or 4 bytes per character (Windows, Java, JS)'],
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const mode = String(options.mode ?? 'auto');
    const decoded = decodeAny(input, { css: Boolean(options.css) });

    if (mode === 'encode') {
      return { output: encodeText(input, String(options.target) as NotationId, Boolean(options.keepAscii)) };
    }
    if (mode === 'decode' || (mode === 'auto' && decoded.count > 0)) {
      const notes: string[] = [];
      if (decoded.unknown.length) notes.push(`Not recognised: ${[...new Set(decoded.unknown)].slice(0, 5).join(' ')}`);
      if (mode === 'decode' && decoded.count === 0) return { output: input, info: 'No escapes or entities found; the text is unchanged.' };
      const chars = [...new Set([...decoded.text].filter((c) => c.codePointAt(0)! > 126 || /[&<>"']/.test(c)))];
      const explained = chars.length && chars.length <= 12 ? `\n\n— Characters —\n\n${explain(chars.join(''))}` : '';
      return {
        output: decoded.text + explained,
        info: `${decoded.count} escape${decoded.count === 1 ? '' : 's'} decoded${notes.length ? ` · ${notes.join(' · ')}` : ''}`,
      };
    }
    return { output: explain(input) };
  },
};

export default tool;
