import { keccak_256, sha3_256, sha3_512 } from '@noble/hashes/sha3.js';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function bytesToHex(bytes: Uint8Array, uppercase: boolean): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return uppercase ? hex.toUpperCase() : hex;
}

const sha3KeccakTool: TextToolDefinition = {
  id: 'sha3-keccak',
  name: 'SHA-3 & Keccak Hash Generator',
  category: 'Hashes',
  description: 'Compute NIST SHA3-256, SHA3-512, and Ethereum-style Keccak-256 digests.',
  keywords: ['SHA-3 / Keccak Hash', 'sha-3 & keccak hash', 'sha3', 'keccak', 'sha3-256', 'sha3-512', 'keccak-256', 'ethereum'],
  kind: 'text',
  resultView: { kind: 'fields' },
  generatorMode: true,
  allowSwap: false,
  inputPlaceholder: 'Enter text to hash with SHA-3 / Keccak...',
  options: [
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All (SHA3-256, SHA3-512, Keccak-256)' },
        { value: 'sha3-256', label: 'SHA3-256' },
        { value: 'sha3-512', label: 'SHA3-512' },
        { value: 'keccak-256', label: 'Keccak-256' },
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
      const algorithm = String(options.algorithm ?? 'all');

      if (algorithm === 'sha3-256') {
        return { output: bytesToHex(sha3_256(data), uppercase), info: 'SHA3-256' };
      }
      if (algorithm === 'sha3-512') {
        return { output: bytesToHex(sha3_512(data), uppercase), info: 'SHA3-512' };
      }
      if (algorithm === 'keccak-256') {
        return { output: bytesToHex(keccak_256(data), uppercase), info: 'Keccak-256' };
      }

      const lines = [
        `SHA3-256:   ${bytesToHex(sha3_256(data), uppercase)}`,
        `SHA3-512:   ${bytesToHex(sha3_512(data), uppercase)}`,
        `Keccak-256: ${bytesToHex(keccak_256(data), uppercase)}`,
      ];
      return { output: lines.join('\n'), info: `${data.length} UTF-8 bytes hashed` };
    } catch {
      return {
        output: '',
        error: 'Failed to compute SHA-3 / Keccak digest.',
      };
    }
  },
};

export default sha3KeccakTool;
