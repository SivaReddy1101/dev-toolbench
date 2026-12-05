import type { TextToolDefinition, ToolOptionValues } from '../types';

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  algorithm: 'AES-GCM' | 'AES-CBC',
  usage: KeyUsage,
): Promise<CryptoKey> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('WebCrypto API (crypto.subtle) is not available in this environment.');
  }

  const encoder = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: algorithm, length: 256 },
    false,
    [usage],
  );
}

const aesCipherTool: TextToolDefinition = {
  id: 'aes-cipher',
  name: 'AES Encryption & Decryption',
  category: 'Encryption & Keys',
  description:
    'Encrypt and decrypt text using AES-GCM or AES-CBC with PBKDF2-SHA256 key derivation (Base64 salt:iv:ciphertext).',
  keywords: ['Encrypt / Decrypt Text (AES)', 'aes encrypt / decrypt', 'aes', 'gcm', 'cbc', 'encrypt', 'decrypt', 'cipher', 'pbkdf2', 'webcrypto'],
  kind: 'text',
  inputLabel: 'Plaintext or Ciphertext (salt:iv:ciphertext)',
  outputLabel: 'Result',
  inputPlaceholder: 'Enter text to encrypt, or salt:iv:ciphertext to decrypt...',
  outputPlaceholder: 'Encrypted or decrypted output will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'encrypt',
      choices: [
        { value: 'encrypt', label: 'Encrypt' },
        { value: 'decrypt', label: 'Decrypt' },
      ],
    },
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'AES-GCM',
      choices: [
        { value: 'AES-GCM', label: 'AES-256-GCM (Authenticated)' },
        { value: 'AES-CBC', label: 'AES-256-CBC' },
      ],
    },
    {
      id: 'passphrase',
      label: 'Passphrase',
      type: 'text',
      defaultValue: '',
      placeholder: 'Enter secret passphrase...',
    },
  ],
  async run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const passphrase = String(options.passphrase ?? '');
    if (!passphrase) {
      return {
        output: '',
        error: 'Please enter a passphrase.',
      };
    }

    const algorithm: 'AES-GCM' | 'AES-CBC' =
      options.algorithm === 'AES-CBC' ? 'AES-CBC' : 'AES-GCM';
    const ivLength = algorithm === 'AES-GCM' ? 12 : 16;
    const mode = options.mode === 'decrypt' ? 'decrypt' : 'encrypt';

    try {
      const cryptoObj = globalThis.crypto;
      if (!cryptoObj?.subtle) {
        return {
          output: '',
          error: 'WebCrypto API (crypto.subtle) is not available in this environment.',
        };
      }

      if (mode === 'encrypt') {
        const salt = cryptoObj.getRandomValues(new Uint8Array(SALT_BYTES));
        const iv = cryptoObj.getRandomValues(new Uint8Array(ivLength));
        const key = await deriveAesKey(passphrase, salt, algorithm, 'encrypt');
        const plaintextBytes = new TextEncoder().encode(input);

        const cipherBuffer = await cryptoObj.subtle.encrypt(
          { name: algorithm, iv },
          key,
          plaintextBytes,
        );
        const cipherBytes = new Uint8Array(cipherBuffer);

        const output = `${bytesToBase64(salt)}:${bytesToBase64(iv)}:${bytesToBase64(cipherBytes)}`;
        return {
          output,
          info: `Encrypted with ${algorithm} (PBKDF2-SHA256, ${PBKDF2_ITERATIONS.toLocaleString()} iterations)`,
        };
      }

      const parts = input.trim().split(':');
      if (parts.length !== 3 || parts.some((p) => p.length === 0)) {
        return {
          output: '',
          error: 'Invalid ciphertext format. Expected Base64 "salt:iv:ciphertext".',
        };
      }

      const salt = base64ToBytes(parts[0]);
      const iv = base64ToBytes(parts[1]);
      const cipherBytes = base64ToBytes(parts[2]);

      if (salt.length !== SALT_BYTES) {
        return {
          output: '',
          error: `Invalid salt length (${salt.length} bytes; expected ${SALT_BYTES}).`,
        };
      }
      if (iv.length !== ivLength) {
        return {
          output: '',
          error: `Invalid IV length for ${algorithm} (${iv.length} bytes; expected ${ivLength}).`,
        };
      }

      const key = await deriveAesKey(passphrase, salt, algorithm, 'decrypt');
      const plainBuffer = await cryptoObj.subtle.decrypt(
        { name: algorithm, iv },
        key,
        cipherBytes,
      );

      const output = new TextDecoder('utf-8', { fatal: true }).decode(plainBuffer);
      return {
        output,
        info: `Decrypted with ${algorithm}`,
      };
    } catch {
      return {
        output: '',
        error:
          mode === 'decrypt'
            ? 'Decryption failed: wrong passphrase, algorithm mismatch, or corrupted ciphertext.'
            : 'Encryption failed due to an unexpected WebCrypto error.',
      };
    }
  },
};

export default aesCipherTool;
