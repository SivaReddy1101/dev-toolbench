import type { TextToolDefinition, ToolOptionValues } from '../types';

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const AMBIGUOUS = new Set(['0', 'O', '1', 'l', 'I']);

function randomIndex(maxExclusive: number): number {
  const maxUnbiased = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= maxUnbiased);
  return value % maxExclusive;
}

function filterAmbiguous(chars: string, exclude: boolean): string {
  if (!exclude) return chars;
  return Array.from(chars)
    .filter((c) => !AMBIGUOUS.has(c))
    .join('');
}

function generatePassword(length: number, pools: string[]): string {
  const combined = pools.join('');
  const chars: string[] = [];

  if (length >= pools.length) {
    for (const pool of pools) {
      chars.push(pool[randomIndex(pool.length)]);
    }
  }

  while (chars.length < length) {
    chars.push(combined[randomIndex(combined.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

const passwordGeneratorTool: TextToolDefinition = {
  id: 'password-generator',
  name: 'Password Generator',
  category: 'Passwords, Tokens & Auth',
  description: 'Generate cryptographically random passwords with configurable character sets and entropy.',
  keywords: ['password', 'passphrase', 'random', 'crypto', 'security', 'entropy'],
  kind: 'text',
  resultView: { kind: 'list' },
  random: true,
  generatorMode: true,
  outputLabel: 'Generated Passwords',
  options: [
    {
      id: 'length',
      label: 'Length',
      type: 'number',
      defaultValue: 16,
      min: 4,
      max: 128,
    },
    {
      id: 'count',
      label: 'Count',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 50,
    },
    {
      id: 'uppercase',
      label: 'Uppercase (A-Z)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'lowercase',
      label: 'Lowercase (a-z)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'numbers',
      label: 'Numbers (0-9)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'symbols',
      label: 'Symbols (!@#$...)',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'excludeAmbiguous',
      label: 'Exclude ambiguous (0, O, 1, l, I)',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    try {
      const length = Number(options.length ?? 16);
      const count = Number(options.count ?? 5);

      if (!Number.isInteger(length) || length < 4 || length > 128) {
        return {
          output: '',
          error: 'Length must be a whole number between 4 and 128.',
        };
      }
      if (!Number.isInteger(count) || count < 1 || count > 50) {
        return {
          output: '',
          error: 'Count must be a whole number between 1 and 50.',
        };
      }

      const excludeAmbiguous = Boolean(options.excludeAmbiguous);
      const pools: string[] = [];

      if (options.uppercase !== false) {
        pools.push(filterAmbiguous(UPPERCASE, excludeAmbiguous));
      }
      if (options.lowercase !== false) {
        pools.push(filterAmbiguous(LOWERCASE, excludeAmbiguous));
      }
      if (options.numbers !== false) {
        pools.push(filterAmbiguous(NUMBERS, excludeAmbiguous));
      }
      if (options.symbols !== false) {
        pools.push(SYMBOLS);
      }

      const validPools = pools.filter((p) => p.length > 0);
      if (validPools.length === 0) {
        return {
          output: '',
          error: 'Select at least one character set.',
        };
      }

      const poolSize = validPools.reduce((sum, p) => sum + p.length, 0);
      const entropyBits = Math.round(length * Math.log2(poolSize) * 10) / 10;

      const passwords: string[] = [];
      for (let i = 0; i < count; i++) {
        passwords.push(generatePassword(length, validPools));
      }

      return {
        output: passwords.join('\n'),
        info: `${count} password${count === 1 ? '' : 's'} • ~${entropyBits} bits entropy`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate passwords.',
      };
    }
  },
};

export default passwordGeneratorTool;
