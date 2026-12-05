import {
  exportJWK,
  exportPKCS8,
  exportSPKI,
  importJWK,
  importPKCS8,
  importSPKI,
  type JWK,
} from 'jose';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const FALLBACK_ALGS = ['RS256', 'ES256', 'ES384', 'ES512', 'EdDSA', 'PS256'] as const;

function inferAlgFromJwk(jwk: JWK): string | undefined {
  if (typeof jwk.alg === 'string' && jwk.alg) {
    return jwk.alg;
  }
  if (jwk.kty === 'RSA') {
    return 'RS256';
  }
  if (jwk.kty === 'EC') {
    if (jwk.crv === 'P-384') return 'ES384';
    if (jwk.crv === 'P-521') return 'ES512';
    return 'ES256';
  }
  if (jwk.kty === 'OKP') {
    return 'EdDSA';
  }
  return undefined;
}

async function pemToJwk(pem: string, requestedAlg: string): Promise<JWK> {
  const isPrivate = pem.includes('-----BEGIN PRIVATE KEY-----');
  const isPublic = pem.includes('-----BEGIN PUBLIC KEY-----');

  if (!isPrivate && !isPublic) {
    throw new Error(
      'Unsupported PEM format. Expected SPKI ("BEGIN PUBLIC KEY") or PKCS#8 ("BEGIN PRIVATE KEY").',
    );
  }

  const candidates =
    requestedAlg && requestedAlg !== 'auto'
      ? [requestedAlg]
      : [...FALLBACK_ALGS];

  let lastError: unknown;
  for (const alg of candidates) {
    try {
      const key = isPrivate
        ? await importPKCS8(pem, alg, { extractable: true })
        : await importSPKI(pem, alg, { extractable: true });
      return await exportJWK(key);
    } catch (err) {
      lastError = err;
    }
  }

  const detail =
    lastError instanceof Error ? lastError.message : 'Unable to import PEM key.';
  throw new Error(detail);
}

async function jwkToPem(rawJson: string, requestedAlg: string): Promise<{ pem: string; kind: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON input for JWK.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('JWK must be a JSON object.');
  }

  const jwk = parsed as JWK;
  if (jwk.kty === 'oct') {
    throw new Error('Symmetric ("oct") JWKs cannot be converted to SPKI/PKCS#8 PEM.');
  }

  const alg =
    requestedAlg && requestedAlg !== 'auto'
      ? requestedAlg
      : inferAlgFromJwk(jwk);

  const key = await importJWK(jwk, alg, { extractable: true });
  if (key instanceof Uint8Array) {
    throw new Error('Symmetric keys cannot be exported as SPKI/PKCS#8 PEM.');
  }

  const isPrivate = 'd' in jwk && typeof jwk.d === 'string' && jwk.d.length > 0;
  const pem = isPrivate ? await exportPKCS8(key) : await exportSPKI(key);
  return { pem, kind: isPrivate ? 'PKCS#8 Private Key' : 'SPKI Public Key' };
}

const pemJwkTool: TextToolDefinition = {
  id: 'pem-jwk',
  name: 'PEM to JWK Key Converter',
  category: 'Encryption & Keys',
  description:
    'Convert asymmetric keys between PEM (SPKI / PKCS#8) and JSON Web Key (JWK) format.',
  keywords: ['Key Format Converter (PEM ↔ JWK)', 'pem <-> jwk converter', 'pem', 'jwk', 'spki', 'pkcs8', 'jose', 'rsa', 'ecdsa', 'ed25519', 'convert'],
  kind: 'text',
  inputLabel: 'PEM or JWK',
  outputLabel: 'Converted Key',
  inputPlaceholder: 'Paste SPKI/PKCS#8 PEM or JWK JSON...',
  outputPlaceholder: 'Converted JWK or PEM will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Conversion Mode',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'pem-to-jwk', label: 'PEM -> JWK' },
        { value: 'jwk-to-pem', label: 'JWK -> PEM' },
      ],
    },
    {
      id: 'alg',
      label: 'Algorithm Hint',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'RS256', label: 'RS256 (RSA)' },
        { value: 'PS256', label: 'PS256 (RSA-PSS)' },
        { value: 'ES256', label: 'ES256 (P-256)' },
        { value: 'ES384', label: 'ES384 (P-384)' },
        { value: 'ES512', label: 'ES512 (P-521)' },
        { value: 'EdDSA', label: 'EdDSA (Ed25519)' },
      ],
    },
  ],
  async run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const modeOption = String(options.mode ?? 'auto');
    const algOption = String(options.alg ?? 'auto');
    const detectedPem = trimmed.startsWith('-----BEGIN ');
    const effectiveMode =
      modeOption === 'auto'
        ? detectedPem
          ? 'pem-to-jwk'
          : 'jwk-to-pem'
        : modeOption;

    try {
      if (effectiveMode === 'pem-to-jwk') {
        const jwk = await pemToJwk(trimmed, algOption);
        return {
          output: JSON.stringify(jwk, null, 2),
          info: `Converted PEM to ${jwk.kty ?? 'unknown'} JWK`,
        };
      }

      const { pem, kind } = await jwkToPem(trimmed, algOption);
      return {
        output: pem,
        info: `Converted JWK to ${kind} PEM`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Conversion failed.';
      return {
        output: '',
        error: `Could not convert key: ${detail}`,
      };
    }
  },
};

export default pemJwkTool;
