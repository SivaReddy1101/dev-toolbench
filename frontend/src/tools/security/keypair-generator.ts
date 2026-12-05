import type { TextToolDefinition, ToolOptionValues } from '../types';

function arrayBufferToPem(buffer: ArrayBuffer, label: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary);
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

const keypairGeneratorTool: TextToolDefinition = {
  id: 'keypair-generator',
  name: 'RSA & EC Key Pair Generator',
  category: 'Encryption & Keys',
  description:
    'Generate RSA-2048/4096 or ECDSA P-256/P-384 asymmetric key pairs in SPKI/PKCS#8 PEM format using WebCrypto.',
  keywords: ['Public / Private Key Generator (RSA, EC)', 'key pair generator (pem)', 'keypair', 'rsa', 'ecdsa', 'p256', 'p384', 'pem', 'spki', 'pkcs8', 'generate'],
  kind: 'text',
  random: true,
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'Generated Key Pair (PEM)',
  outputPlaceholder: 'Generated SPKI public key and PKCS#8 private key will appear here...',
  options: [
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'ECDSA-P256',
      choices: [
        { value: 'ECDSA-P256', label: 'ECDSA P-256' },
        { value: 'ECDSA-P384', label: 'ECDSA P-384' },
        { value: 'RSA-2048', label: 'RSA-2048 (SHA-256)' },
        { value: 'RSA-4096', label: 'RSA-4096 (SHA-256)' },
      ],
    },
  ],
  async run(_input: string, options: ToolOptionValues) {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      return {
        output: '',
        error: 'WebCrypto API (crypto.subtle) is not available in this environment.',
      };
    }

    const alg = String(options.algorithm ?? 'ECDSA-P256');

    try {
      let keyGenParams: RsaHashedKeyGenParams | EcKeyGenParams;
      switch (alg) {
        case 'RSA-2048':
          keyGenParams = {
            name: 'RSASSA-PKCS1-v1_5',
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: 'SHA-256',
          };
          break;
        case 'RSA-4096':
          keyGenParams = {
            name: 'RSASSA-PKCS1-v1_5',
            modulusLength: 4096,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: 'SHA-256',
          };
          break;
        case 'ECDSA-P384':
          keyGenParams = {
            name: 'ECDSA',
            namedCurve: 'P-384',
          };
          break;
        case 'ECDSA-P256':
        default:
          keyGenParams = {
            name: 'ECDSA',
            namedCurve: 'P-256',
          };
          break;
      }

      const keyPair = await subtle.generateKey(keyGenParams, true, ['sign', 'verify']);
      const spki = await subtle.exportKey('spki', keyPair.publicKey);
      const pkcs8 = await subtle.exportKey('pkcs8', keyPair.privateKey);

      const publicPem = arrayBufferToPem(spki, 'PUBLIC KEY');
      const privatePem = arrayBufferToPem(pkcs8, 'PRIVATE KEY');

      return {
        output: `${publicPem}\n\n${privatePem}`,
        info: `Generated ${alg} key pair (SPKI + PKCS#8 PEM)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected WebCrypto error.';
      return {
        output: '',
        error: `Failed to generate ${alg} key pair: ${detail}`,
      };
    }
  },
};

export default keypairGeneratorTool;
