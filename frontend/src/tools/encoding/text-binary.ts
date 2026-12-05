import type { TextToolDefinition, ToolOptionValues } from '../types';

function encodeTextToBinary(input: string, spaced: boolean): string {
  const bytes = new TextEncoder().encode(input);
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    parts.push(bytes[i].toString(2).padStart(8, '0'));
  }
  return parts.join(spaced ? ' ' : '');
}

function decodeBinaryToText(input: string): string {
  const cleaned = input.replace(/\s+/g, '');
  if (!cleaned) return '';

  if (cleaned.length % 8 !== 0 || !/^[01]+$/.test(cleaned)) {
    throw new Error('Invalid 8-bit binary input.');
  }

  const bytes = new Uint8Array(cleaned.length / 8);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 8, i * 8 + 8), 2);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const textBinaryTool: TextToolDefinition = {
  id: 'text-binary',
  name: 'Text to Binary Converter',
  category: 'Encoding & Decoding',
  description: 'Convert UTF-8 text to 8-bit binary representation or decode binary back to text.',
  keywords: ['Text ↔ Binary (0s and 1s)', 'text <-> binary', 'binary', 'bits', '01', 'utf8', 'encode', 'decode'],
  kind: 'text',
  inputPlaceholder: 'Enter text or 8-bit binary (e.g. 01001000 01101001)...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'encode',
      choices: [
        { value: 'encode', label: 'Text to Binary' },
        { value: 'decode', label: 'Binary to Text' },
      ],
    },
    {
      id: 'spaced',
      label: 'Space-separated Bytes',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const spaced = options.spaced !== false;

    if (direction === 'encode') {
      const output = encodeTextToBinary(input, spaced);
      return { output, info: `${output.length} chars` };
    }

    try {
      const output = decodeBinaryToText(input);
      return { output, info: `${output.length} chars` };
    } catch {
      return {
        output: '',
        error: 'Input must be groups of 8 binary digits (0/1) decoding to valid UTF-8.',
      };
    }
  },
};

export default textBinaryTool;
