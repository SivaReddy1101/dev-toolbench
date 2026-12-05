import { hmac } from '@noble/hashes/hmac.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { sha256 } from '@noble/hashes/sha2.js';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function decodeBase32(input: string): Uint8Array {
  const cleaned = input.replace(/[\s=-]+/g, '').toUpperCase();
  if (!cleaned) {
    throw new Error('Base32 secret is empty.');
  }

  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error(
        `Invalid Base32 character "${cleaned[i]}". Only A-Z and 2-7 are allowed.`,
      );
    }
    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(output);
}

function encodeCounterBE(counter: number): Uint8Array {
  const buf = new Uint8Array(8);
  const view = new DataView(buf.buffer);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);
  return buf;
}

function parseTimestampSeconds(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) {
    return Math.floor(Date.now() / 1000);
  }
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) {
    throw new Error('Invalid timestamp. Enter a Unix epoch in seconds or an ISO-8601 date.');
  }
  return Math.floor(parsed / 1000);
}

const totpGeneratorTool: TextToolDefinition = {
  id: 'totp-generator',
  name: '2FA Code Generator (TOTP)',
  category: 'Passwords, Tokens & Auth',
  description:
    'Generate RFC 6238 Time-based One-Time Passwords (TOTP) from a Base32-encoded secret.',
  keywords: ['totp 2fa generator', 'totp', '2fa', 'otp', 'mfa', 'authenticator', 'rfc6238', 'base32'],
  kind: 'text',
  inputLabel: 'Base32 Secret',
  outputLabel: 'TOTP Code',
  inputPlaceholder: 'Paste Base32 secret, e.g. JBSWY3DPEHPK3PXP',
  outputPlaceholder: '6-digit or 8-digit TOTP code will appear here...',
  allowSwap: false,
  options: [
    {
      id: 'digits',
      label: 'Digits',
      type: 'select',
      defaultValue: '6',
      choices: [
        { value: '6', label: '6 digits' },
        { value: '8', label: '8 digits' },
      ],
    },
    {
      id: 'period',
      label: 'Period (seconds)',
      type: 'number',
      defaultValue: 30,
      min: 1,
      max: 300,
      step: 1,
    },
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'SHA1',
      choices: [
        { value: 'SHA1', label: 'HMAC-SHA1 (standard)' },
        { value: 'SHA256', label: 'HMAC-SHA256' },
      ],
    },
    {
      id: 'timestamp',
      label: 'Timestamp Override (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'Leave blank for current time, or Unix seconds',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const key = decodeBase32(trimmed);
      const digits = options.digits === '8' ? 8 : 6;
      const rawPeriod = Number(options.period ?? 30);
      if (!Number.isFinite(rawPeriod) || rawPeriod < 1 || rawPeriod > 300) {
        return {
          output: '',
          error: 'Period must be between 1 and 300 seconds.',
        };
      }
      const period = Math.floor(rawPeriod);
      const algorithm = options.algorithm === 'SHA256' ? 'SHA256' : 'SHA1';

      const epochSeconds = parseTimestampSeconds(String(options.timestamp ?? ''));
      const counter = Math.floor(epochSeconds / period);
      const counterBytes = encodeCounterBE(counter);

      const digest =
        algorithm === 'SHA256'
          ? hmac(sha256, key, counterBytes)
          : hmac(sha1, key, counterBytes);

      const offset = digest[digest.length - 1] & 0x0f;
      const binaryCode =
        ((digest[offset] & 0x7f) << 24) |
        ((digest[offset + 1] & 0xff) << 16) |
        ((digest[offset + 2] & 0xff) << 8) |
        (digest[offset + 3] & 0xff);

      const otp = (binaryCode % 10 ** digits).toString().padStart(digits, '0');
      const remaining = period - (epochSeconds % period);

      return {
        output: otp,
        info: `${digits}-digit ${algorithm} TOTP (${remaining}s remaining in ${period}s window)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return {
        output: '',
        error: `Failed to generate TOTP: ${detail}`,
      };
    }
  },
};

export default totpGeneratorTool;
