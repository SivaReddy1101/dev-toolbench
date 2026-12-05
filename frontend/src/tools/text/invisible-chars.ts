import type { TextToolDefinition } from '../types';

function isSpecialInvisible(code: number): boolean {
  return (
    code <= 0x1f ||
    code === 0x7f ||
    code === 0x00a0 ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x2028 && code <= 0x202e) ||
    code === 0x2060 ||
    code === 0xfeff
  );
}

const invisibleCharsTool: TextToolDefinition = {
  id: 'invisible-chars',
  name: 'Hidden Character Finder',
  category: 'Text Analysis & Compare',
  description:
    'Reveal spaces (·), tabs (→), LF (↵), CR (␍), and zero-width or control characters ([U+XXXX]).',
  keywords: ['Show Hidden / Invisible Characters', 'invisible character inspector', 'invisible', 'whitespace', 'zero-width', 'control', 'hidden', 'unicode'],
  kind: 'text',
  allowSwap: false,
  inputPlaceholder: 'Paste text to inspect invisible characters...',
  outputPlaceholder: 'Annotated text will appear here...',
  options: [],
  run(input: string) {
    if (!input) {
      return { output: '' };
    }

    let spaces = 0;
    let tabs = 0;
    let lfs = 0;
    let crs = 0;
    let special = 0;
    const out: string[] = [];

    for (const ch of input) {
      if (ch === ' ') {
        spaces++;
        out.push('·');
      } else if (ch === '\t') {
        tabs++;
        out.push('→');
      } else if (ch === '\n') {
        lfs++;
        out.push('↵\n');
      } else if (ch === '\r') {
        crs++;
        out.push('␍');
      } else {
        const code = ch.codePointAt(0) ?? 0;
        if (isSpecialInvisible(code)) {
          special++;
          out.push(`[U+${code.toString(16).toUpperCase().padStart(4, '0')}]`);
        } else {
          out.push(ch);
        }
      }
    }

    const total = spaces + tabs + lfs + crs + special;
    return {
      output: out.join(''),
      info: `Total invisible: ${total} (${spaces} space, ${tabs} tab, ${lfs} LF, ${crs} CR, ${special} control/zero-width)`,
    };
  },
};

export default invisibleCharsTool;
