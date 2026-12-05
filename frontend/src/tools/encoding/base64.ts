import type { TextToolDefinition, ToolOptionValues } from '../types';

function encodeUtf8ToBase64(text: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  if (!urlSafe) return base64;
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64ToUtf8(encoded: string): string {
  const normalized = encoded.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);

  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const base64Tool: TextToolDefinition = {
  id: 'base64',
  name: 'Base64 Encoder & Decoder',
  category: 'Encoding & Decoding',
  description: 'Encode text to Base64 or decode Base64 back to UTF-8 text.',
  keywords: ['Base64 Encode / Decode', 'base64', 'encode', 'decode', 'btoa', 'atob', 'urlsafe'],
  kind: 'text',
  inputPlaceholder: 'Enter text to encode or Base64 string to decode...',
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
      id: 'urlSafe',
      label: 'URL-safe',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const urlSafe = Boolean(options.urlSafe);

    if (direction === 'encode') {
      const output = encodeUtf8ToBase64(input, urlSafe);
      return { output, info: `${output.length} chars` };
    }

    try {
      const output = decodeBase64ToUtf8(input);
      return { output, info: `${output.length} chars` };
    } catch {
      return {
        output: '',
        error: 'Input is not valid Base64 or does not decode to valid UTF-8 text.',
      };
    }
  },
};

export default base64Tool;
