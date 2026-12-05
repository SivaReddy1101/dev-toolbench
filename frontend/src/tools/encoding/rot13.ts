import type { TextToolDefinition, ToolOptionValues } from '../types';

function caesarShift(input: string, shift: number): string {
  const normalized = ((shift % 26) + 26) % 26;
  let out = '';

  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + normalized) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + normalized) % 26) + 97);
    } else {
      out += input[i];
    }
  }

  return out;
}

const rot13Tool: TextToolDefinition = {
  id: 'rot13',
  name: 'ROT13 & Caesar Cipher',
  category: 'Encoding & Decoding',
  description: 'Apply ROT13 or a custom Caesar cipher shift to ASCII letters.',
  keywords: ['ROT13 / Caesar Shift Cipher', 'rot13 / caesar cipher', 'rot13', 'caesar', 'cipher', 'shift', 'rotate'],
  kind: 'text',
  inputPlaceholder: 'Enter text to rotate...',
  options: [
    {
      id: 'shift',
      label: 'Shift',
      type: 'number',
      defaultValue: 13,
      min: -25,
      max: 25,
      step: 1,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const rawShift = Number(options.shift ?? 13);
    if (!Number.isFinite(rawShift) || !Number.isInteger(rawShift)) {
      return {
        output: '',
        error: 'Shift must be a whole number.',
      };
    }

    const output = caesarShift(input, rawShift);
    return { output, info: `shift ${rawShift}` };
  },
};

export default rot13Tool;
