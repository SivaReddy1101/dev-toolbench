import type { TextToolDefinition, ToolOptionValues } from '../types';

const INSECURE_WARNING =
  'WARNING: Legacy/CTF use only — RC4, XOR, and Vigenère are cryptographically broken and insecure.';

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.replace(/\s+/g, '');
  if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(cleaned)) {
    throw new Error('Invalid hex input.');
  }
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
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

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64.trim());
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function runRc4(data: Uint8Array, key: Uint8Array): Uint8Array {
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    s[i] = i;
  }

  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 0xff;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
  }

  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff;
    j = (j + s[i]) & 0xff;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
    const keystream = s[(s[i] + s[j]) & 0xff];
    out[k] = data[k] ^ keystream;
  }
  return out;
}

function runXor(data: Uint8Array, key: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    out[i] = data[i] ^ key[i % key.length];
  }
  return out;
}

function runVigenere(text: string, key: string, decrypt: boolean): string {
  const shifts: number[] = [];
  for (let i = 0; i < key.length; i++) {
    const code = key.toUpperCase().charCodeAt(i);
    if (code >= 65 && code <= 90) {
      shifts.push(code - 65);
    }
  }
  if (shifts.length === 0) {
    throw new Error('Vigenère key must contain at least one ASCII letter (A-Z).');
  }

  let out = '';
  let keyIdx = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      const shift = shifts[keyIdx % shifts.length];
      const delta = decrypt ? 26 - shift : shift;
      out += String.fromCharCode(((code - 65 + delta) % 26) + 65);
      keyIdx++;
    } else if (code >= 97 && code <= 122) {
      const shift = shifts[keyIdx % shifts.length];
      const delta = decrypt ? 26 - shift : shift;
      out += String.fromCharCode(((code - 97 + delta) % 26) + 97);
      keyIdx++;
    } else {
      out += text[i];
    }
  }
  return out;
}

const legacyCiphersTool: TextToolDefinition = {
  id: 'legacy-ciphers',
  name: 'Classic Ciphers (Vigenère, XOR)',
  category: 'Encryption & Keys',
  description:
    'Encrypt or decrypt using RC4, repeating-key XOR, or Vigenère. INSECURE — for legacy compatibility, education, and CTF challenges only.',
  keywords: ['Old Ciphers (RC4, XOR, Vigenère)', 'legacy ciphers (rc4 / xor / vigenère)', 'rc4', 'xor', 'vigenere', 'cipher', 'legacy', 'ctf', 'insecure'],
  kind: 'text',
  inputLabel: 'Input Text / Ciphertext',
  outputLabel: 'Output',
  inputPlaceholder: 'Enter plaintext or ciphertext...',
  outputPlaceholder: 'Cipher output will appear here...',
  options: [
    {
      id: 'cipher',
      label: 'Cipher',
      type: 'select',
      defaultValue: 'vigenere',
      choices: [
        { value: 'vigenere', label: 'Vigenère (Insecure / Classic)' },
        { value: 'xor', label: 'Repeating-Key XOR (Insecure / CTF)' },
        { value: 'rc4', label: 'RC4 Stream Cipher (Insecure / Legacy)' },
      ],
    },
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
      id: 'key',
      label: 'Key',
      type: 'text',
      defaultValue: '',
      placeholder: 'Enter cipher key...',
    },
    {
      id: 'encoding', showWhen: { option: 'cipher', is: ['xor', 'rc4'] },
      label: 'Ciphertext format',
      type: 'select',
      defaultValue: 'hex',
      choices: [
        { value: 'hex', label: 'Hex' },
        { value: 'base64', label: 'Base64' },
        { value: 'text', label: 'UTF-8 Text' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const key = String(options.key ?? '');
    if (!key) {
      return {
        output: '',
        error: 'Please enter a key.',
      };
    }

    const cipher = String(options.cipher ?? 'vigenere');
    const decrypt = options.mode === 'decrypt';
    const encoding = String(options.encoding ?? 'hex');

    try {
      if (cipher === 'vigenere') {
        const output = runVigenere(input, key, decrypt);
        return {
          output,
          info: INSECURE_WARNING,
        };
      }

      const encoder = new TextEncoder();
      const keyBytes = encoder.encode(key);

      let inputBytes: Uint8Array;
      if (decrypt) {
        if (encoding === 'hex') {
          inputBytes = hexToBytes(input);
        } else if (encoding === 'base64') {
          inputBytes = base64ToBytes(input);
        } else {
          inputBytes = encoder.encode(input);
        }
      } else {
        inputBytes = encoder.encode(input);
      }

      const resultBytes =
        cipher === 'rc4' ? runRc4(inputBytes, keyBytes) : runXor(inputBytes, keyBytes);

      let output: string;
      if (decrypt) {
        output = new TextDecoder().decode(resultBytes);
      } else if (encoding === 'hex') {
        output = bytesToHex(resultBytes);
      } else if (encoding === 'base64') {
        output = bytesToBase64(resultBytes);
      } else {
        output = new TextDecoder().decode(resultBytes);
      }

      return {
        output,
        info: INSECURE_WARNING,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Cipher operation failed.';
      return {
        output: '',
        error: `Cipher error: ${detail}`,
      };
    }
  },
};

export default legacyCiphersTool;
