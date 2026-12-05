import type { TextToolDefinition, ToolOptionValues } from '../types';

const NATO: Record<string, string> = {
  A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India',
  J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
  S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
  '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four', '5': 'Five', '6': 'Six', '7': 'Seven',
  '8': 'Eight', '9': 'Nine', '-': 'Dash', '.': 'Dot', '_': 'Underscore', '@': 'At',
};

export function toNato(text: string, markCase: boolean): string {
  return text
    .split(/\r?\n/)
    .map((line) =>
      [...line]
        .map((ch) => {
          if (ch === ' ') return '(space)';
          const word = NATO[ch.toUpperCase()];
          if (!word) return ch;
          if (markCase && /[a-z]/i.test(ch)) return ch === ch.toUpperCase() ? word.toUpperCase() : word.toLowerCase();
          return word;
        })
        .join(' '),
    )
    .join('\n');
}

const tool: TextToolDefinition = {
  id: 'nato-phonetic',
  name: 'NATO Phonetic Alphabet Speller',
  category: 'Encoding & Decoding',
  description: 'Spell out codes, IDs and passwords as Alfa Bravo Charlie… for reading over the phone.',
  keywords: ['Spell It Out (NATO Alfa, Bravo…)', 'nato phonetic alphabet', 'nato', 'phonetic', 'alphabet', 'spell', 'alfa', 'bravo', 'radio'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'AB12-xy',
  options: [{ id: 'markCase', label: 'Show case (UPPER / lower)', type: 'boolean', defaultValue: true }],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    return { output: toNato(input, Boolean(options.markCase)) };
  },
};

export default tool;
