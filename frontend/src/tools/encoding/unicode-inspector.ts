import type { TextToolDefinition } from '../types';

function category(ch: string): string {
  if (/\p{Lu}/u.test(ch)) return 'Upper letter';
  if (/\p{Ll}/u.test(ch)) return 'Lower letter';
  if (/\p{L}/u.test(ch)) return 'Letter';
  if (/\p{Nd}/u.test(ch)) return 'Digit';
  if (/\p{N}/u.test(ch)) return 'Number';
  if (/\p{Extended_Pictographic}/u.test(ch)) return 'Emoji/symbol';
  if (/\p{Zs}/u.test(ch)) return 'Space';
  if (/\p{Cc}/u.test(ch)) return 'Control';
  if (/\p{Cf}/u.test(ch)) return 'Format (invisible)';
  if (/\p{M}/u.test(ch)) return 'Combining mark';
  if (/\p{P}/u.test(ch)) return 'Punctuation';
  if (/\p{S}/u.test(ch)) return 'Symbol';
  return 'Other';
}

export function inspect(text: string): string[] {
  const enc = new TextEncoder();
  return [...text].map((ch, i) => {
    const cp = ch.codePointAt(0)!;
    const utf8 = [...enc.encode(ch)].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const utf16 = [...Array(ch.length).keys()].map((k) => ch.charCodeAt(k).toString(16).toUpperCase().padStart(4, '0')).join(' ');
    const shown = cp === 127 ? 'DEL' : cp < 32 ? `^${String.fromCharCode(cp + 64)}` : /\p{Cf}|\p{Zs}/u.test(ch) ? '·' : ch;
    return [String(i + 1).padStart(4), shown.padEnd(3), `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`.padEnd(8), String(cp).padEnd(7), utf8.padEnd(11), utf16.padEnd(9), `&#${cp};`.padEnd(9), category(ch)].join('  ');
  });
}

const tool: TextToolDefinition = {
  id: 'unicode-inspector',
  name: 'Unicode Character Inspector',
  category: 'Characters & Symbols',
  description: 'See every character’s code point, decimal value, UTF-8 and UTF-16 bytes, HTML entity and type — handy for odd characters and emoji.',
  keywords: ['Inspect Characters (Unicode Code Points)', 'unicode character inspector', 'unicode', 'code point', 'utf-8', 'utf-16', 'bytes', 'emoji', 'character', 'charcode', 'inspect'],
  kind: 'text',
  resultView: { kind: 'table' },
  inputMode: 'compact',
  allowSwap: false,
  inputPlaceholder: 'Café ☕ – naïve',
  options: [],
  run(input: string) {
    if (!input) return { output: '' };
    const rows = inspect(input);
    const bytes = new TextEncoder().encode(input).length;
    return {
      output: [['#'.padStart(4), 'Chr', 'Code'.padEnd(8), 'Decimal', 'UTF-8'.padEnd(11), 'UTF-16'.padEnd(9), 'HTML'.padEnd(9), 'Type'].join('  '), ...rows].join('\n'),
      info: `${rows.length} characters · ${input.length} UTF-16 units · ${bytes} UTF-8 bytes`,
    };
  },
};

export default tool;
