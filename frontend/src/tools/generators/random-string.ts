import type { TextToolDefinition, ToolOptionValues } from '../types';

const CHARSETS: Record<string, string> = {
  alphanumeric: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  alpha: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numeric: '0123456789',
  hex: '0123456789abcdef',
};

function randomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const maxUnbiased = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= maxUnbiased);
  return value % maxExclusive;
}

const randomStringTool: TextToolDefinition = {
  id: 'random-string',
  name: 'Random String Generator',
  category: 'Generators & IDs',
  description: 'Generate cryptographically random alphanumeric, hex, or custom-charset strings.',
  keywords: ['Random Text / Token Generator', 'random string generator', 'random', 'string', 'token', 'hex', 'alphanumeric', 'charset'],
  kind: 'text',
  resultView: { kind: 'list' },
  random: true,
  generatorMode: true,
  outputLabel: 'Generated Strings',
  options: [
    {
      id: 'charset',
      label: 'Character set',
      type: 'select',
      defaultValue: 'alphanumeric',
      choices: [
        { value: 'alphanumeric', label: 'Alphanumeric (A-Za-z0-9)' },
        { value: 'alpha', label: 'Letters (A-Za-z)' },
        { value: 'lowercase', label: 'Lowercase (a-z)' },
        { value: 'uppercase', label: 'Uppercase (A-Z)' },
        { value: 'numeric', label: 'Digits (0-9)' },
        { value: 'hex', label: 'Hexadecimal (0-9a-f)' },
        { value: 'custom', label: 'Custom charset' },
      ],
    },
    {
      id: 'customCharset',
      label: 'Custom characters',
      type: 'text',
      defaultValue: 'ABCDEF0123456789',
      placeholder: 'Used when Character set is Custom',
    },
    {
      id: 'length',
      label: 'Length',
      type: 'number',
      defaultValue: 16,
      min: 1,
      max: 1024,
    },
    {
      id: 'count',
      label: 'Count',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    try {
      const length = Number(options.length ?? 16);
      const count = Number(options.count ?? 5);

      if (!Number.isInteger(length) || length < 1 || length > 1024) {
        return {
          output: '',
          error: 'Length must be a whole number between 1 and 1024.',
        };
      }
      if (!Number.isInteger(count) || count < 1 || count > 100) {
        return {
          output: '',
          error: 'Count must be a whole number between 1 and 100.',
        };
      }

      const charsetKey = String(options.charset ?? 'alphanumeric');
      const pool =
        charsetKey === 'custom'
          ? String(options.customCharset ?? '')
          : (CHARSETS[charsetKey] ?? CHARSETS.alphanumeric);

      if (pool.length === 0) {
        return {
          output: '',
          error: 'Custom character set cannot be empty.',
        };
      }

      const results: string[] = [];
      for (let i = 0; i < count; i++) {
        let s = '';
        for (let j = 0; j < length; j++) {
          s += pool[randomIndex(pool.length)];
        }
        results.push(s);
      }

      return {
        output: results.join('\n'),
        info: `${count} × ${length}-char string${count === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate random strings.',
      };
    }
  },
};

export default randomStringTool;
