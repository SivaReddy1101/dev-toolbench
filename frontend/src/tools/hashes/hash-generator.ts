import { md5, sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function bytesToHex(bytes: Uint8Array, uppercase: boolean): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return uppercase ? hex.toUpperCase() : hex;
}

const hashGeneratorTool: TextToolDefinition = {
  id: 'hash-generator',
  name: 'Hash Generator (MD5, SHA-256)',
  category: 'Hashes',
  description: 'Compute MD5, SHA-1, SHA-256, and SHA-512 cryptographic digests of UTF-8 text.',
  keywords: ['Text Hash (MD5, SHA-1, SHA-256, SHA-512)', 'hash generator (md5 / sha-1 / sha-2)', 'hash', 'md5', 'sha1', 'sha256', 'sha512', 'digest', 'checksum'],
  kind: 'text',
  resultView: { kind: 'fields' },
  generatorMode: true,
  allowSwap: false,
  inputPlaceholder: 'Enter text to hash (empty string is also valid)...',
  options: [
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All (MD5, SHA-1, SHA-256, SHA-512)' },
        { value: 'md5', label: 'MD5' },
        { value: 'sha1', label: 'SHA-1' },
        { value: 'sha256', label: 'SHA-256' },
        { value: 'sha512', label: 'SHA-512' },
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

      if (algorithm === 'md5') {
        return { output: bytesToHex(md5(data), uppercase), info: 'MD5 (128-bit)' };
      }
      if (algorithm === 'sha1') {
        return { output: bytesToHex(sha1(data), uppercase), info: 'SHA-1 (160-bit)' };
      }
      if (algorithm === 'sha256') {
        return { output: bytesToHex(sha256(data), uppercase), info: 'SHA-256 (256-bit)' };
      }
      if (algorithm === 'sha512') {
        return { output: bytesToHex(sha512(data), uppercase), info: 'SHA-512 (512-bit)' };
      }

      const lines = [
        `MD5:     ${bytesToHex(md5(data), uppercase)}`,
        `SHA-1:   ${bytesToHex(sha1(data), uppercase)}`,
        `SHA-256: ${bytesToHex(sha256(data), uppercase)}`,
        `SHA-512: ${bytesToHex(sha512(data), uppercase)}`,
      ];
      return { output: lines.join('\n'), info: `${data.length} UTF-8 bytes hashed` };
    } catch {
      return {
        output: '',
        error: 'Failed to compute hash digest.',
      };
    }
  },
};

export default hashGeneratorTool;
