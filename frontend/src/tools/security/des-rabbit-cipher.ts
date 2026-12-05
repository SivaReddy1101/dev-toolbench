import type { TextToolDefinition, ToolOptionValues } from '../types';

type Algo = 'DES' | 'TripleDES' | 'Rabbit' | 'RC4' | 'RC4Drop' | 'AES';

const tool: TextToolDefinition = {
  id: 'des-rabbit-cipher',
  name: 'DES, 3DES, Rabbit & RC4 Encryption',
  category: 'Encryption & Keys',
  description:
    'Encrypt or decrypt with older ciphers still found in legacy systems: DES, Triple DES (3DES), Rabbit, RC4 and RC4-Drop (plus AES for comparison). Works with a passphrase (OpenSSL / CryptoJS “U2FsdGVkX1…” format) or a raw key and IV in hex. These ciphers are weak: use only to read or talk to old systems.',
  keywords: ['DES / Triple DES / Rabbit / RC4 Encrypt & Decrypt', 'des encrypt', 'triple des', '3des', 'tripledes', 'rabbit cipher', 'rc4', 'rc4drop', 'cryptojs', 'openssl enc', 'legacy encryption', 'decrypt des'],
  kind: 'text',
  inputPlaceholder: 'Text to encrypt, or Base64/hex ciphertext to decrypt',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'encrypt',
      choices: [
        { value: 'encrypt', label: 'Encrypt' },
        { value: 'decrypt', label: 'Decrypt' },
      ],
    },
    {
      id: 'algo',
      label: 'Cipher',
      type: 'select',
      defaultValue: 'TripleDES',
      choices: [
        { value: 'TripleDES', label: 'Triple DES (3DES)' },
        { value: 'DES', label: 'DES' },
        { value: 'Rabbit', label: 'Rabbit (stream)' },
        { value: 'RC4', label: 'RC4 (stream)' },
        { value: 'RC4Drop', label: 'RC4-Drop (stream)' },
        { value: 'AES', label: 'AES (modern, for comparison)' },
      ],
    },
    {
      id: 'keyMode',
      label: 'Key',
      type: 'select',
      defaultValue: 'passphrase',
      choices: [
        { value: 'passphrase', label: 'Passphrase (OpenSSL / CryptoJS compatible)' },
        { value: 'hex', label: 'Raw key + IV in hex' },
      ],
    },
    { id: 'key', label: 'Passphrase or key (hex)', type: 'text', defaultValue: '', placeholder: 'secret  —  or 0123456789abcdef… for hex' },
    { id: 'iv', showWhen: { option: 'keyMode', is: ['hex'] }, label: 'IV (hex)', type: 'text', defaultValue: '', placeholder: '8 bytes for DES/3DES = 16 hex characters' },
    {
      id: 'mode', showWhen: { option: 'algo', is: ['TripleDES', 'DES', 'AES'] },
      label: 'Block mode',
      type: 'select',
      defaultValue: 'CBC',
      group: 'Advanced',
      choices: ['CBC', 'ECB', 'CFB', 'OFB', 'CTR'].map((m) => ({ value: m, label: m })),
    },
    {
      id: 'padding', showWhen: { option: 'algo', is: ['TripleDES', 'DES', 'AES'] },
      label: 'Padding',
      type: 'select',
      defaultValue: 'Pkcs7',
      group: 'Advanced',
      choices: [
        { value: 'Pkcs7', label: 'PKCS#7 (standard)' },
        { value: 'ZeroPadding', label: 'Zeros' },
        { value: 'Iso10126', label: 'ISO 10126' },
        { value: 'AnsiX923', label: 'ANSI X.923' },
        { value: 'NoPadding', label: 'None' },
      ],
    },
    {
      id: 'encoding',
      label: 'Ciphertext format',
      type: 'select',
      defaultValue: 'base64',
      group: 'Advanced',
      choices: [
        { value: 'base64', label: 'Base64' },
        { value: 'hex', label: 'Hex' },
      ],
    },
  ],
  examples: [
    { label: 'Encrypt with passphrase', input: 'Hello, legacy system!', options: { direction: 'encrypt', algo: 'TripleDES', keyMode: 'passphrase', key: 'secret' } },
    {
      label: 'DES with raw key',
      input: 'Hello',
      options: { direction: 'encrypt', algo: 'DES', keyMode: 'hex', key: '133457799bbcdff1', iv: '0000000000000000', mode: 'CBC' },
    },
  ],
  async run(input: string, o: ToolOptionValues) {
    if (!input) return { output: '' };
    const CryptoJS = (await import('crypto-js')).default;
    const algo = String(o.algo ?? 'TripleDES') as Algo;
    const cipher = CryptoJS[algo];
    const key = String(o.key ?? '');
    if (!key) return { output: '', error: 'Enter a passphrase or key in the options.' };
    const stream = algo === 'Rabbit' || algo === 'RC4' || algo === 'RC4Drop';
    const cfg: Record<string, unknown> = {};
    if (!stream) {
      cfg.mode = CryptoJS.mode[String(o.mode ?? 'CBC') as 'CBC'];
      cfg.padding = CryptoJS.pad[String(o.padding ?? 'Pkcs7') as 'Pkcs7'];
    }
    const hexMode = o.keyMode === 'hex';
    let keyArg: string | CryptoJS.lib.WordArray = key;
    if (hexMode) {
      if (!/^[0-9a-fA-F]+$/.test(key) || key.length % 2) return { output: '', error: 'The key must be hex (0-9, a-f), an even number of characters.' };
      keyArg = CryptoJS.enc.Hex.parse(key);
      const iv = String(o.iv ?? '');
      if (iv) {
        if (!/^[0-9a-fA-F]+$/.test(iv)) return { output: '', error: 'The IV must be hex.' };
        cfg.iv = CryptoJS.enc.Hex.parse(iv);
      } else if (!stream && o.mode !== 'ECB') return { output: '', error: `${o.mode ?? 'CBC'} mode needs an IV in raw key mode (or choose ECB).` };
    }
    const hexOut = o.encoding === 'hex';
    try {
      if (o.direction === 'decrypt') {
        const text = input.trim();
        const params = hexOut && hexMode ? CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Hex.parse(text) }) : text;
        const plain = cipher.decrypt(params as never, keyArg as never, cfg).toString(CryptoJS.enc.Utf8);
        if (!plain) return { output: '', error: 'Could not decrypt: wrong key, cipher, mode or format.' };
        return { output: plain };
      }
      const enc = cipher.encrypt(input, keyArg as never, cfg);
      // Passphrase mode always uses OpenSSL's Base64 "Salted__" format: the salt is needed to decrypt.
      const output = hexMode && hexOut ? enc.ciphertext.toString(CryptoJS.enc.Hex) : enc.toString();
      return {
        output,
        info: hexMode ? 'Raw key mode: keep the key and IV to decrypt' : 'Passphrase mode: OpenSSL-compatible (Salted__ header)',
      };
    } catch (err) {
      return { output: '', error: `Could not ${o.direction === 'decrypt' ? 'decrypt' : 'encrypt'}: ${err instanceof Error ? err.message : 'bad input'}` };
    }
  },
};

export default tool;
