import type { TextToolDefinition, ToolOptionValues } from '../types';

function encodeTextToHex(input: string, uppercase: boolean, spaced: boolean): string {
  const bytes = new TextEncoder().encode(input);
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    const hex = bytes[i].toString(16).padStart(2, '0');
    parts.push(uppercase ? hex.toUpperCase() : hex);
  }
  return parts.join(spaced ? ' ' : '');
}

function decodeHexToText(input: string): string {
  const cleaned = input.replace(/\s+/g, '');
  if (!cleaned) return '';

  if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error('Invalid hexadecimal string.');
  }

  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const hexTool: TextToolDefinition = {
  id: 'hex-codec',
  name: 'Text to Hex Converter',
  category: 'Encoding & Decoding',
  description: 'Convert UTF-8 text to hexadecimal bytes or decode hex back to UTF-8 text.',
  keywords: ['Text ↔ Hex', 'hex encode / decode', 'hex', 'hexadecimal', 'encode', 'decode', 'utf8'],
  kind: 'text',
  inputPlaceholder: 'Enter UTF-8 text or hex string (e.g. 48 65 6c 6c 6f)...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'encode',
      choices: [
        { value: 'encode', label: 'Encode' },
        { value: 'decode', label: 'Decode' },
      ],
    },
    {
      id: 'uppercase',
      label: 'Uppercase',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'spaced',
      label: 'Space-separated',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const uppercase = Boolean(options.uppercase);
    const spaced = options.spaced !== false;

    if (direction === 'encode') {
      const output = encodeTextToHex(input, uppercase, spaced);
      return { output, info: `${output.length} chars` };
    }

    try {
      const output = decodeHexToText(input);
      return { output, info: `${output.length} chars` };
    } catch {
      return {
        output: '',
        error: 'Input must be even-length hexadecimal digits decoding to valid UTF-8.',
      };
    }
  },
};

export default hexTool;
