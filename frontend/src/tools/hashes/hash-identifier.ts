import type { TextToolDefinition } from '../types';

const RULES: [RegExp, string[]][] = [
  [/^\$2[abxy]?\$\d{2}\$[./A-Za-z0-9]{53}$/, ['bcrypt']],
  [/^\$argon2(id|i|d)\$/, ['Argon2']],
  [/^\$6\$/, ['SHA-512 crypt (Linux /etc/shadow)']],
  [/^\$5\$/, ['SHA-256 crypt']],
  [/^\$1\$/, ['MD5 crypt']],
  [/^\$apr1\$/, ['Apache MD5 (htpasswd)']],
  [/^\$y\$/, ['yescrypt']],
  [/^scrypt:|^\$scrypt\$/, ['scrypt']],
  [/^pbkdf2[_:$]/i, ['PBKDF2']],
  [/^\{SSHA\}/i, ['Salted SHA-1 (LDAP)']],
  [/^[a-f0-9]{8}$/i, ['CRC32', 'Adler-32']],
  [/^[a-f0-9]{16}$/i, ['MySQL 3.x OLD_PASSWORD', 'CRC64', 'half MD5']],
  [/^[a-f0-9]{32}$/i, ['MD5', 'MD4', 'NTLM', 'RIPEMD-128']],
  [/^\*[A-F0-9]{40}$/, ['MySQL 4.1+ PASSWORD()']],
  [/^[a-f0-9]{40}$/i, ['SHA-1', 'RIPEMD-160']],
  [/^[a-f0-9]{56}$/i, ['SHA-224', 'SHA3-224']],
  [/^[a-f0-9]{64}$/i, ['SHA-256', 'SHA3-256', 'BLAKE2s-256', 'Keccak-256']],
  [/^[a-f0-9]{96}$/i, ['SHA-384', 'SHA3-384']],
  [/^[a-f0-9]{128}$/i, ['SHA-512', 'SHA3-512', 'BLAKE2b-512', 'Whirlpool']],
  [/^[A-Za-z0-9+/]{22}==$/, ['MD5 (Base64)']],
  [/^[A-Za-z0-9+/]{27}=$/, ['SHA-1 (Base64)']],
  [/^[A-Za-z0-9+/]{43}=$/, ['SHA-256 (Base64)']],
  [/^[A-Za-z0-9+/]{86}==$/, ['SHA-512 (Base64)']],
];

export function identifyHash(hash: string): string[] {
  const h = hash.trim();
  for (const [re, names] of RULES) if (re.test(h)) return names;
  return [];
}

const tool: TextToolDefinition = {
  id: 'hash-identifier',
  name: 'Hash Type Identifier',
  category: 'Hashes',
  description: 'Guess which algorithm made a hash from its length and format: MD5, SHA-1/256/512, bcrypt, Argon2, crypt(3), NTLM and more. One per line.',
  keywords: ['Which Hash Is This?', 'hash identifier', 'hash', 'identify', 'detect', 'type', 'md5', 'sha', 'bcrypt', 'which hash', 'analyzer'],
  kind: 'text',
  resultView: { kind: 'cards' },
  inputMode: 'compact',
  allowSwap: false,
  inputPlaceholder: '5d41402abc4b2a76b9719d911017c592\n$2b$12$...',
  options: [],
  run(input: string) {
    const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return { output: '' };
    return {
      output: lines
        .map((l) => {
          const names = identifyHash(l);
          const short = l.length > 40 ? l.slice(0, 37) + '…' : l;
          return `${short}\n  ${names.length ? 'Likely: ' + names.join(', ') : 'Unknown format'}  (${l.length} chars)`;
        })
        .join('\n\n'),
      info: 'Length-based guess: same-length algorithms cannot be told apart',
    };
  },
};

export default tool;
