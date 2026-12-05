import { hmac } from '@noble/hashes/hmac.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const hmacGeneratorTool: TextToolDefinition = {
  id: 'hmac-generator',
  name: 'HMAC Generator',
  category: 'Passwords, Tokens & Auth',
  description:
    'Compute HMAC-SHA256, HMAC-SHA512, or HMAC-SHA1 message authentication codes.',
  keywords: ['Signed Hash (HMAC)', 'hmac generator', 'hmac', 'sha256', 'sha512', 'sha1', 'hash', 'mac', 'signature', 'auth'],
  kind: 'text',
  inputLabel: 'Message',
  outputLabel: 'HMAC Digest',
  inputPlaceholder: 'Enter message to authenticate...',
  outputPlaceholder: 'HMAC digest will appear here...',
  options: [
    {
      id: 'secret',
      label: 'Secret Key',
      type: 'text',
      defaultValue: '',
      placeholder: 'Enter secret key...',
    },
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'SHA-256',
      choices: [
        { value: 'SHA-256', label: 'HMAC-SHA256' },
        { value: 'SHA-512', label: 'HMAC-SHA512' },
        { value: 'SHA-1', label: 'HMAC-SHA1' },
      ],
    },
    {
      id: 'encoding',
      label: 'Output Encoding',
      type: 'select',
      defaultValue: 'hex',
      choices: [
        { value: 'hex', label: 'Hex (lowercase)' },
        { value: 'base64', label: 'Base64' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    try {
      const encoder = new TextEncoder();
      const keyBytes = encoder.encode(String(options.secret ?? ''));
      const msgBytes = encoder.encode(input);

      const algorithm = String(options.algorithm ?? 'SHA-256');
      let digest: Uint8Array;

      switch (algorithm) {
        case 'SHA-512':
          digest = hmac(sha512, keyBytes, msgBytes);
          break;
        case 'SHA-1':
          digest = hmac(sha1, keyBytes, msgBytes);
          break;
        case 'SHA-256':
        default:
          digest = hmac(sha256, keyBytes, msgBytes);
          break;
      }

      const encoding = options.encoding === 'base64' ? 'base64' : 'hex';
      const output =
        encoding === 'base64' ? bytesToBase64(digest) : bytesToHex(digest);

      return {
        output,
        info: `HMAC-${algorithm} (${digest.length * 8}-bit, ${encoding})`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return {
        output: '',
        error: `Failed to compute HMAC: ${detail}`,
      };
    }
  },
};

export default hmacGeneratorTool;
