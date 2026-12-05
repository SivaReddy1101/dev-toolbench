import type { TextToolDefinition, ToolOptionValues } from '../types';

function parseBigIntInBase(raw: string, base: 2 | 8 | 10 | 16): bigint | null {
  let s = raw.trim().replace(/_/g, '');
  if (!s) return null;

  let negative = false;
  if (s.startsWith('-')) {
    negative = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }

  if (!s) return null;

  // Strip optional base prefix if it matches
  if (base === 2 && (s.startsWith('0b') || s.startsWith('0B'))) s = s.slice(2);
  if (base === 8 && (s.startsWith('0o') || s.startsWith('0O'))) s = s.slice(2);
  if (base === 16 && (s.startsWith('0x') || s.startsWith('0X'))) s = s.slice(2);

  if (!s) return null;

  const validators: Record<2 | 8 | 10 | 16, RegExp> = {
    2: /^[01]+$/,
    8: /^[0-7]+$/,
    10: /^[0-9]+$/,
    16: /^[0-9a-fA-F]+$/,
  };

  if (!validators[base].test(s)) {
    return null;
  }

  let value: bigint;
  if (base === 10) {
    value = BigInt(s);
  } else if (base === 2) {
    value = BigInt(`0b${s}`);
  } else if (base === 8) {
    value = BigInt(`0o${s}`);
  } else {
    value = BigInt(`0x${s}`);
  }

  return negative ? -value : value;
}

function detectBase(raw: string): 2 | 8 | 10 | 16 {
  const s = raw.trim().replace(/^[+-]/, '');
  if (s.startsWith('0b') || s.startsWith('0B')) return 2;
  if (s.startsWith('0o') || s.startsWith('0O')) return 8;
  if (s.startsWith('0x') || s.startsWith('0X')) return 16;
  return 10;
}

function formatBase(value: bigint, base: 2 | 8 | 10 | 16): string {
  const sign = value < 0n ? '-' : '';
  const abs = value < 0n ? -value : value;
  return sign + abs.toString(base);
}

const numberBaseTool: TextToolDefinition = {
  id: 'number-base',
  name: 'Number Base Converter',
  category: 'Numbers & Maths',
  description: 'Convert integers between Binary (2), Octal (8), Decimal (10), and Hexadecimal (16), including arbitrary-precision BigInt.',
  keywords: ['Number Base Converter (Binary, Hex, Octal)', 'number base converter', 'number', 'base', 'radix', 'binary', 'octal', 'decimal', 'hex', 'hexadecimal', 'bigint'],
  kind: 'text',
  inputMode: 'line',
  inputPlaceholder: 'Enter an integer (e.g. 255, 0xFF, 0b1010, or a huge integer)...',
  outputPlaceholder: 'Converted bases will appear here...',
  options: [
    {
      id: 'inputBase',
      label: 'Input base',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect (0b / 0o / 0x / dec)' },
        { value: '2', label: 'Binary (base 2)' },
        { value: '8', label: 'Octal (base 8)' },
        { value: '10', label: 'Decimal (base 10)' },
        { value: '16', label: 'Hexadecimal (base 16)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '' };
      }

      const rawBase = String(options.inputBase ?? 'auto');
      const base: 2 | 8 | 10 | 16 =
        rawBase === '2'
          ? 2
          : rawBase === '8'
            ? 8
            : rawBase === '10'
              ? 10
              : rawBase === '16'
                ? 16
                : detectBase(trimmed);

      const value = parseBigIntInBase(trimmed, base);
      if (value === null) {
        return {
          output: '',
          error: `Invalid base-${base} integer: "${trimmed}".`,
        };
      }

      const bin = formatBase(value, 2);
      const oct = formatBase(value, 8);
      const dec = formatBase(value, 10);
      const hexLower = formatBase(value, 16);
      const hexUpper = hexLower.toUpperCase();

      const output = [
        `Decimal (10):      ${dec}`,
        `Hexadecimal (16):  0x${hexUpper.replace(/^-/, '')}${value < 0n ? ' (negative: ' + hexUpper + ')' : ''}`,
        `Hex (lowercase):   ${hexLower}`,
        `Octal (8):         ${oct}`,
        `Binary (2):        ${bin}`,
      ].join('\n');

      return {
        output,
        info: `Base ${base} → Dec ${dec}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert number base.',
      };
    }
  },
};

export default numberBaseTool;
