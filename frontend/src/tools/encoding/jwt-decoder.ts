import type { TextToolDefinition, ToolOptionValues } from '../types';

function decodeBase64UrlToUtf8(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error('Invalid Base64URL characters.');
  }
  const padLength = (4 - (normalized.length % 4)) % 4;
  const binary = atob(normalized + '='.repeat(padLength));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function formatClaimTimestamp(label: string, value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const date = new Date(value * 1000);
  return `${label}: ${value} (${date.toISOString()})`;
}

const jwtDecoderTool: TextToolDefinition = {
  id: 'jwt-decoder',
  name: 'JWT Decoder',
  category: 'Passwords, Tokens & Auth',
  description:
    'Decode JWT header and payload JSON offline, including human-readable exp/iat/nbf timestamps.',
  keywords: ['Read a JWT Token', 'jwt decoder', 'jwt', 'token', 'decode', 'json', 'claims', 'exp', 'iat', 'nbf'],
  kind: 'text',
  allowSwap: false,
  inputPlaceholder: 'Paste JWT token (eyJhbGciOi...)...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const parts = trimmed.split('.');
    if (parts.length !== 3 || !parts[0] || !parts[1]) {
      return {
        output: '',
        error: 'JWT must have 3 dot-separated parts (header.payload.signature).',
      };
    }

    try {
      const headerJson = JSON.parse(decodeBase64UrlToUtf8(parts[0])) as unknown;
      const payloadJson = JSON.parse(decodeBase64UrlToUtf8(parts[1])) as Record<
        string,
        unknown
      >;

      const lines: string[] = [
        '=== Header ===',
        JSON.stringify(headerJson, null, 2),
        '',
        '=== Payload ===',
        JSON.stringify(payloadJson, null, 2),
      ];

      const timingLines: string[] = [];
      const iatLine = formatClaimTimestamp('Issued At (iat)', payloadJson.iat);
      const nbfLine = formatClaimTimestamp('Not Before (nbf)', payloadJson.nbf);
      const expLine = formatClaimTimestamp('Expires (exp)', payloadJson.exp);

      if (iatLine) timingLines.push(iatLine);
      if (nbfLine) timingLines.push(nbfLine);
      if (expLine) timingLines.push(expLine);

      const nowSec = Math.floor(Date.now() / 1000);
      if (typeof payloadJson.exp === 'number' && Number.isFinite(payloadJson.exp)) {
        const diff = payloadJson.exp - nowSec;
        timingLines.push(
          diff <= 0
            ? `Status: EXPIRED (${Math.abs(diff)}s ago)`
            : `Status: Valid (expires in ${diff}s)`,
        );
      } else {
        timingLines.push('Status: No exp claim present');
      }

      if (typeof payloadJson.nbf === 'number' && payloadJson.nbf > nowSec) {
        timingLines.push(`Note: Not yet active (${payloadJson.nbf - nowSec}s until nbf)`);
      }

      lines.push('', '=== Timestamps & Status ===', ...timingLines);
      lines.push(
        '',
        `Signature: ${parts[2] ? `${parts[2].length} chars (not verified offline)` : 'None'}`,
      );

      return {
        output: lines.join('\n'),
        info: 'Decoded offline (signature not verified)',
      };
    } catch {
      return {
        output: '',
        error: 'Could not decode JWT header or payload as valid Base64URL JSON.',
      };
    }
  },
};

export default jwtDecoderTool;
