import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(encoded: string): Uint8Array {
  const normalized = encoded.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const binary = atob(normalized + '='.repeat(padLength));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const gzipCodecTool: TextToolDefinition = {
  id: 'gzip-codec',
  name: 'GZip Compressor & Decompressor',
  category: 'Encoding & Decoding',
  description: 'Compress UTF-8 text to Base64-encoded GZip or decompress Base64 GZip back to text.',
  keywords: ['GZip Compress / Decompress', 'gzip', 'compress', 'decompress', 'fflate', 'base64', 'zlib'],
  kind: 'text',
  inputPlaceholder: 'Enter text to compress or Base64-encoded GZip string to decompress...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'compress',
      choices: [
        { value: 'compress', label: 'Compress (Text -> Base64 GZip)' },
        { value: 'decompress', label: 'Decompress (Base64 GZip -> Text)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decompress' ? 'decompress' : 'compress';

    if (direction === 'compress') {
      try {
        const raw = strToU8(input);
        const compressed = gzipSync(raw);
        const output = bytesToBase64(compressed);
        return {
          output,
          info: `${raw.length} B -> ${compressed.length} B (${output.length} Base64 chars)`,
        };
      } catch {
        return {
          output: '',
          error: 'Failed to compress input with GZip.',
        };
      }
    }

    try {
      const compressed = base64ToBytes(input);
      const decompressed = gunzipSync(compressed);
      const output = strFromU8(decompressed);
      return {
        output,
        info: `${compressed.length} B -> ${decompressed.length} B`,
      };
    } catch {
      return {
        output: '',
        error: 'Input is not valid Base64-encoded GZip data.',
      };
    }
  },
};

export default gzipCodecTool;
