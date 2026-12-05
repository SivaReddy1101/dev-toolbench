import type { TextToolDefinition } from '../types';

const TABLE: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error('Roman numerals cover whole numbers 1 to 3999.');
  let out = '';
  for (const [v, s] of TABLE) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

export function fromRoman(s: string): number {
  const up = s.trim().toUpperCase();
  if (!/^[MDCLXVI]+$/.test(up)) throw new Error(`"${s}" contains characters that are not Roman numerals.`);
  const val: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let total = 0;
  for (let i = 0; i < up.length; i++) {
    const cur = val[up[i]];
    const next = val[up[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  if (toRoman(total) !== up) throw new Error(`"${s}" is not a valid Roman numeral (did you mean ${toRoman(total)}?).`);
  return total;
}

const tool: TextToolDefinition = {
  id: 'roman-numerals',
  name: 'Roman Numeral Converter',
  category: 'Numbers & Maths',
  description: 'Convert numbers 1–3999 to Roman numerals and back. One value per line; direction is detected.',
  keywords: ['Roman Numerals ↔ Numbers', 'roman', 'numeral', 'mcmxcix', 'number', 'convert'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: '2026\nMCMXCIX',
  options: [],
  reference: [
    {
      title: 'Symbols',
      columns: ['Symbol', 'Value'],
      rows: [['I', '1'], ['V', '5'], ['X', '10'], ['L', '50'], ['C', '100'], ['D', '500'], ['M', '1000']],
      note: 'A smaller symbol before a larger one is subtracted: IV = 4, IX = 9, XL = 40, CM = 900.',
    },
  ],
  run(input: string) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    const errors: string[] = [];
    const out = lines.map((line) => {
      const t = line.trim();
      try {
        return /^\d+$/.test(t) ? `${t} = ${toRoman(Number(t))}` : `${t.toUpperCase()} = ${fromRoman(t)}`;
      } catch (e) {
        errors.push((e as Error).message);
        return `${t} = ?`;
      }
    });
    return { output: out.join('\n'), error: errors[0] };
  },
};

export default tool;
