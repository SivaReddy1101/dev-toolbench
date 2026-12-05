import type { TextToolDefinition, ToolOptionValues } from '../types';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(input: string, padding: boolean): string {
  const bytes = new TextEncoder().encode(input);
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  if (padding) {
    while (output.length % 8 !== 0) {
      output += '=';
    }
  }

  return output;
}

function decodeBase32(input: string): string {
  const cleaned = input.replace(/\s+/g, '').toUpperCase();
  if (!cleaned) return '';

  const unpadded = cleaned.replace(/=+$/, '');
  const padCount = cleaned.length - unpadded.length;

  if (padCount > 0 && cleaned.length % 8 !== 0) {
    throw new Error('Invalid Base32 padding length.');
  }
  if (!/^[A-Z2-7]*$/.test(unpadded)) {
    throw new Error('Invalid Base32 character.');
  }

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < unpadded.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(unpadded[i]);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
}

const base32Tool: TextToolDefinition = {
  id: 'base32',
  name: 'Base32 Encoder & Decoder',
  category: 'Encoding & Decoding',
  description: 'Encode UTF-8 text to RFC 4648 Base32 or decode Base32 back to text.',
  keywords: ['Base32 Encode / Decode', 'base32', 'rfc4648', 'encode', 'decode'],
  kind: 'text',
  inputPlaceholder: 'Enter text to encode or Base32 string to decode...',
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
      id: 'padding',
      label: 'Include Padding (=)',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const padding = options.padding !== false;

    if (direction === 'encode') {
      const output = encodeBase32(input, padding);
      return { output, info: `${output.length} chars` };
    }

    try {
      const output = decodeBase32(input);
      return { output, info: `${output.length} chars` };
    } catch {
      return {
        output: '',
        error: 'Input is not valid RFC 4648 Base32 or does not decode to valid UTF-8 text.',
      };
    }
  },
};

export default base32Tool;
