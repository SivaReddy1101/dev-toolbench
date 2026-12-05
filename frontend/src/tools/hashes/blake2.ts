import { blake2b, blake2s } from '@noble/hashes/blake2.js';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function bytesToHex(bytes: Uint8Array, uppercase: boolean): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return uppercase ? hex.toUpperCase() : hex;
}

const blake2Tool: TextToolDefinition = {
  id: 'blake2',
  name: 'BLAKE2 Hash Generator',
  category: 'Hashes',
  description: 'Compute BLAKE2b (512-bit) and BLAKE2s (256-bit) cryptographic digests.',
  keywords: ['BLAKE2 Hash', 'blake2b / blake2s hash', 'blake2', 'blake2b', 'blake2s', 'hash', 'digest'],
  kind: 'text',
  resultView: { kind: 'fields' },
  generatorMode: true,
  allowSwap: false,
  inputPlaceholder: 'Enter text to hash with BLAKE2...',
  options: [
    {
      id: 'variant',
      label: 'Variant',
      type: 'select',
      defaultValue: 'both',
      choices: [
        { value: 'both', label: 'Both (BLAKE2b & BLAKE2s)' },
        { value: 'blake2b', label: 'BLAKE2b (512-bit)' },
        { value: 'blake2s', label: 'BLAKE2s (256-bit)' },
      ],
    },
    {
      id: 'uppercase',
      label: 'Uppercase Hex',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const data = new TextEncoder().encode(input);
      const uppercase = Boolean(options.uppercase);
      const variant = String(options.variant ?? 'both');

      if (variant === 'blake2b') {
        return { output: bytesToHex(blake2b(data), uppercase), info: 'BLAKE2b (512-bit)' };
      }
      if (variant === 'blake2s') {
        return { output: bytesToHex(blake2s(data), uppercase), info: 'BLAKE2s (256-bit)' };
      }

      const lines = [
        `BLAKE2b: ${bytesToHex(blake2b(data), uppercase)}`,
        `BLAKE2s: ${bytesToHex(blake2s(data), uppercase)}`,
      ];
      return { output: lines.join('\n'), info: `${data.length} UTF-8 bytes hashed` };
    } catch {
      return {
        output: '',
        error: 'Failed to compute BLAKE2 digest.',
      };
    }
  },
};

export default blake2Tool;
