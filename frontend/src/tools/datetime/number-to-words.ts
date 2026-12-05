import type { TextToolDefinition, ToolOptionValues } from '../types';

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function under1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
    if (n) parts.push('and');
  }
  if (n >= 20) parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ''));
  else if (n > 0 || parts.length === 0) parts.push(ONES[n]);
  return parts.join(' ');
}

function groupWords(n: bigint, groups: [bigint, string][]): string {
  if (n === 0n) return 'zero';
  const out: string[] = [];
  for (const [size, name] of groups) {
    if (n >= size) {
      const q = n / size;
      out.push(`${groupWords(q, groups)} ${name}`);
      n %= size;
    }
  }
  if (n > 0n) {
    if (out.length && n < 100n) out.push('and');
    out.push(under1000(Number(n)));
  }
  return out.join(' ');
}

const INTERNATIONAL: [bigint, string][] = [
  [10n ** 15n, 'quadrillion'], [10n ** 12n, 'trillion'], [10n ** 9n, 'billion'], [10n ** 6n, 'million'], [1000n, 'thousand'],
];
const INDIAN: [bigint, string][] = [[10n ** 7n, 'crore'], [10n ** 5n, 'lakh'], [1000n, 'thousand']];

export function numberToWords(text: string, system: 'international' | 'indian'): string {
  const t = text.trim().replace(/[,_\s]/g, '');
  const m = t.match(/^(-)?(\d+)(?:\.(\d+))?$/);
  if (!m) throw new Error(`"${text.trim()}" is not a number.`);
  const words = groupWords(BigInt(m[2]), system === 'indian' ? INDIAN : INTERNATIONAL);
  const frac = m[3] ? ` point ${[...m[3]].map((d) => ONES[Number(d)]).join(' ')}` : '';
  return `${m[1] ? 'minus ' : ''}${words}${frac}`;
}

const tool: TextToolDefinition = {
  id: 'number-to-words',
  name: 'Number to Words Converter',
  category: 'Numbers & Maths',
  description: 'Write numbers out in English words, in international (million/billion) or Indian (lakh/crore) style, e.g. for cheques and invoices.',
  keywords: ['Number to Words (Cheque Amount)', 'number to words', 'number', 'words', 'spell', 'cheque', 'check', 'amount', 'lakh', 'crore', 'million'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: '1234567.89',
  options: [
    {
      id: 'system',
      label: 'Number system',
      type: 'select',
      defaultValue: 'international',
      choices: [
        { value: 'international', label: 'International (million)' },
        { value: 'indian', label: 'Indian (lakh, crore)' },
      ],
    },
    {
      id: 'case',
      label: 'Case',
      type: 'select',
      defaultValue: 'lower',
      choices: [
        { value: 'lower', label: 'lower case' },
        { value: 'title', label: 'Title Case' },
        { value: 'upper', label: 'UPPER CASE' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    try {
      const out = lines.map((l) => {
        let w = numberToWords(l, options.system === 'indian' ? 'indian' : 'international');
        if (options.case === 'upper') w = w.toUpperCase();
        else if (options.case === 'title') w = w.replace(/\b[a-z]/g, (c) => c.toUpperCase());
        return w;
      });
      return { output: out.join('\n') };
    } catch (e) {
      return { output: '', error: (e as Error).message };
    }
  },
};

export default tool;
