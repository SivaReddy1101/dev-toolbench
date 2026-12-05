import type { TextToolDefinition, ToolOptionValues } from '../types';

interface SmCrypto {
  sm2: {
    generateKeyPairHex(): { publicKey: string; privateKey: string };
    doEncrypt(msg: string, publicKey: string, cipherMode?: number): string;
    doDecrypt(enc: string, privateKey: string, cipherMode?: number): string;
    doSignature(msg: string, privateKey: string, opts?: { hash?: boolean; der?: boolean }): string;
    doVerifySignature(msg: string, sig: string, publicKey: string, opts?: { hash?: boolean; der?: boolean }): boolean;
  };
  sm3(msg: string): string;
  sm4: {
    encrypt(msg: string, key: string, opts?: { mode?: string; iv?: string; padding?: string }): string;
    decrypt(enc: string, key: string, opts?: { mode?: string; iv?: string; padding?: string }): string;
  };
}

const isHex = (s: string, len?: number) => /^[0-9a-fA-F]+$/.test(s) && (len === undefined || s.length === len);

const tool: TextToolDefinition = {
  id: 'sm-crypto',
  name: 'SM2, SM3 & SM4 Ciphers',
  category: 'Encryption & Keys',
  description:
    'China’s national standard algorithms: SM3 hash, SM4 block cipher (ECB/CBC, 128-bit key) and SM2 public-key encryption and signatures (make a key pair, encrypt, decrypt, sign, verify). Keys and output in hex.',
  keywords: ['SM2 / SM3 / SM4 (Chinese National Ciphers)', 'sm2', 'sm3', 'sm4', 'guomi', '国密', 'chinese cipher', 'sm2 encrypt', 'sm4 decrypt', 'sm3 hash', 'gm/t'],
  kind: 'text',
  inputPlaceholder: 'Text to hash / encrypt / sign, or hex to decrypt',
  options: [
    {
      id: 'action',
      label: 'Action',
      type: 'select',
      defaultValue: 'sm3',
      choices: [
        { value: 'sm3', label: 'SM3 hash' },
        { value: 'sm4-encrypt', label: 'SM4 encrypt' },
        { value: 'sm4-decrypt', label: 'SM4 decrypt' },
        { value: 'sm2-keys', label: 'SM2 make a key pair' },
        { value: 'sm2-encrypt', label: 'SM2 encrypt (public key)' },
        { value: 'sm2-decrypt', label: 'SM2 decrypt (private key)' },
        { value: 'sm2-sign', label: 'SM2 sign (private key)' },
        { value: 'sm2-verify', label: 'SM2 verify (public key + signature)' },
      ],
    },
    { id: 'key', label: 'Key (hex)', type: 'text', defaultValue: '', placeholder: 'SM4: 32 hex · SM2: public 130 or private 64 hex', description: 'SM4 needs a 32-character hex key. SM2 needs the 130-character public key (starts with 04) or the 64-character private key.' },
    { id: 'iv', label: 'SM4 IV (hex, CBC)', type: 'text', defaultValue: '', placeholder: '32 hex characters; empty = ECB mode' },
    { id: 'signature', label: 'SM2 signature to verify (hex)', type: 'text', defaultValue: '' },
    {
      id: 'cipherMode',
      label: 'SM2 ciphertext order',
      type: 'select',
      defaultValue: '1',
      group: 'Advanced',
      choices: [
        { value: '1', label: 'C1 C3 C2 (current standard)' },
        { value: '0', label: 'C1 C2 C3 (older)' },
      ],
    },
  ],
  examples: [
    { label: 'SM3 of "abc"', input: 'abc', options: { action: 'sm3' } },
    { label: 'SM4 encrypt', input: 'hello world', options: { action: 'sm4-encrypt', key: '0123456789abcdeffedcba9876543210' } },
    { label: 'SM2 key pair', input: '', options: { action: 'sm2-keys' } },
  ],
  async run(input: string, o: ToolOptionValues) {
    const action = String(o.action ?? 'sm3');
    const mod = (await import('sm-crypto')) as unknown as SmCrypto & { default?: SmCrypto };
    const sm = mod.default ?? mod;
    const key = String(o.key ?? '').trim();
    const iv = String(o.iv ?? '').trim();
    const mode = Number(o.cipherMode ?? 1);

    if (action === 'sm2-keys') {
      const kp = sm.sm2.generateKeyPairHex();
      return { output: `Public key (share this)\n${kp.publicKey}\n\nPrivate key (keep secret)\n${kp.privateKey}`, info: 'New random key pair' };
    }
    if (!input) return { output: '' };
    try {
      switch (action) {
        case 'sm3':
          return { output: sm.sm3(input) };
        case 'sm4-encrypt':
        case 'sm4-decrypt': {
          if (!isHex(key, 32)) return { output: '', error: 'SM4 needs a 128-bit key: exactly 32 hex characters.' };
          if (iv && !isHex(iv, 32)) return { output: '', error: 'The IV must be 32 hex characters (or empty for ECB).' };
          const opts = iv ? { mode: 'cbc', iv } : { mode: 'ecb' };
          if (action === 'sm4-encrypt') return { output: sm.sm4.encrypt(input, key, opts), info: iv ? 'SM4-CBC' : 'SM4-ECB' };
          const text = input.trim();
          if (!isHex(text)) return { output: '', error: 'Paste the ciphertext as hex.' };
          const plain = sm.sm4.decrypt(text, key, opts);
          if (!plain) return { output: '', error: 'Could not decrypt: wrong key, IV or ciphertext.' };
          return { output: plain };
        }
        case 'sm2-encrypt':
          if (!isHex(key) || key.length !== 130) return { output: '', error: 'Enter the SM2 public key: 130 hex characters starting with 04.' };
          return { output: sm.sm2.doEncrypt(input, key, mode) };
        case 'sm2-decrypt': {
          if (!isHex(key, 64)) return { output: '', error: 'Enter the SM2 private key: 64 hex characters.' };
          const plain = sm.sm2.doDecrypt(input.trim(), key, mode);
          if (!plain) return { output: '', error: 'Could not decrypt: wrong private key, ciphertext or order (C1C3C2 / C1C2C3).' };
          return { output: plain };
        }
        case 'sm2-sign':
          if (!isHex(key, 64)) return { output: '', error: 'Enter the SM2 private key: 64 hex characters.' };
          return { output: sm.sm2.doSignature(input, key, { hash: true }), info: 'Signature over SM3(Z‖message)' };
        case 'sm2-verify': {
          const sig = String(o.signature ?? '').trim();
          if (!isHex(key) || key.length !== 130) return { output: '', error: 'Enter the SM2 public key: 130 hex characters starting with 04.' };
          if (!isHex(sig)) return { output: '', error: 'Paste the signature (hex) in the options.' };
          const ok = sm.sm2.doVerifySignature(input, sig, key, { hash: true });
          return { output: ok ? '✓ Valid signature: the message was signed by this key and has not changed.' : '✗ Not valid: wrong key, signature or message.' };
        }
      }
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'The operation failed.' };
    }
    return { output: '' };
  },
};

export default tool;
