import type { TextToolDefinition, ToolOptionValues } from '../types';

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....',
  '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.',
  ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-',
  _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
};
const REVERSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export function toMorse(text: string): { output: string; skipped: string[] } {
  const skipped: string[] = [];
  const output = text
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      [...word]
        .map((ch) => {
          const m = MORSE[ch];
          if (!m) skipped.push(ch);
          return m;
        })
        .filter(Boolean)
        .join(' '),
    )
    .join(' / ');
  return { output, skipped };
}

export function fromMorse(code: string): string {
  return code
    .trim()
    .replace(/[•·]/g, '.')
    .replace(/[–—_]/g, '-')
    .split(/\s*(?:\/|\|| {3,})\s*/)
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((sym) => {
          const ch = REVERSE[sym];
          if (!ch) throw new Error(`"${sym}" is not a Morse code letter.`);
          return ch;
        })
        .join(''),
    )
    .join(' ');
}

const tool: TextToolDefinition = {
  id: 'morse-code',
  name: 'Morse Code Translator',
  category: 'Encoding & Decoding',
  description: 'Translate text to Morse code (letters split by spaces, words by /) and back.',
  keywords: ['morse code encode / decode', 'morse', 'dot', 'dash', 'telegraph', 'sos', 'cw'],
  kind: 'text',
  inputPlaceholder: 'SOS Help\n\nor  ... --- ... / .... . .-.. .--.',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'encode', label: 'Text → Morse' },
        { value: 'decode', label: 'Morse → Text' },
      ],
    },
  ],
  examples: [
    { label: 'SOS', input: 'SOS' },
    { label: 'Decode', input: '.... . .-.. .-.. --- / .-- --- .-. .-.. -..' },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    let mode = String(options.mode ?? 'auto');
    if (mode === 'auto') mode = /^[\s.\-/|•·–—_]+$/.test(input) ? 'decode' : 'encode';
    if (mode === 'decode') {
      try {
        return { output: fromMorse(input), info: 'Morse → text' };
      } catch (e) {
        return { output: '', error: (e as Error).message };
      }
    }
    const { output, skipped } = toMorse(input);
    return {
      output,
      info: skipped.length ? `Skipped characters with no Morse code: ${[...new Set(skipped)].join(' ')}` : 'Text → Morse',
    };
  },
};

export default tool;
