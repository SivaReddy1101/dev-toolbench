import type { TextToolDefinition, ToolOptionValues } from '../types';

const STOP_WORDS = new Set(
  'a an and are as at be but by for from has have he her his i in is it its of on or our she so that the their them they this to was we were will with you your'.split(
    ' ',
  ),
);

export function wordFrequency(text: string, opts: { caseSensitive: boolean; skipStop: boolean; minLength: number }) {
  const counts = new Map<string, number>();
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}'_-]*/gu) ?? [];
  for (const w of words) {
    const key = opts.caseSensitive ? w : w.toLowerCase();
    if (key.length < opts.minLength) continue;
    if (opts.skipStop && STOP_WORDS.has(key.toLowerCase())) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return { total: words.length, entries: [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) };
}

const tool: TextToolDefinition = {
  id: 'word-frequency',
  name: 'Word Frequency Counter',
  category: 'Text Analysis & Compare',
  description: 'Count how often each word appears, most frequent first, with percentages and reading time.',
  keywords: ['Most Used Words', 'word frequency counter', 'word', 'frequency', 'count', 'occurrences', 'keyword', 'density', 'reading time', 'top words'],
  kind: 'text',
  resultView: { kind: 'table', columns: ['Word', 'Count', 'Share'] },
  allowSwap: false,
  inputPlaceholder: 'Paste text...',
  options: [
    { id: 'top', label: 'Show top (0 = all)', type: 'number', defaultValue: 50, min: 0, max: 10000 },
    { id: 'minLength', label: 'Min word length', type: 'number', defaultValue: 1, min: 1, max: 30 },
    { id: 'skipStop', label: 'Skip common words (the, and…)', type: 'boolean', defaultValue: true },
    { id: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: false },
    {
      id: 'format',
      label: 'Output',
      type: 'select',
      defaultValue: 'table',
      choices: [
        { value: 'table', label: 'Aligned table' },
        { value: 'csv', label: 'CSV' },
        { value: 'tsv', label: 'Tab separated (Excel)' },
        { value: 'json', label: 'JSON' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const { total, entries } = wordFrequency(input, {
      caseSensitive: Boolean(options.caseSensitive),
      skipStop: options.skipStop !== false,
      minLength: Math.max(1, Number(options.minLength) || 1),
    });
    const top = Math.max(0, Number(options.top) || 0);
    const rows = top ? entries.slice(0, top) : entries;
    const pct = (n: number) => ((n / Math.max(total, 1)) * 100).toFixed(1);
    let output: string;
    switch (options.format) {
      case 'csv':
        output = ['word,count,percent', ...rows.map(([w, n]) => `"${w.replace(/"/g, '""')}",${n},${pct(n)}`)].join('\n');
        break;
      case 'tsv':
        output = ['word\tcount\tpercent', ...rows.map(([w, n]) => `${w}\t${n}\t${pct(n)}`)].join('\n');
        break;
      case 'json':
        output = JSON.stringify(rows.map(([word, count]) => ({ word, count })), null, 2);
        break;
      default: {
        const width = Math.max(4, ...rows.map(([w]) => w.length));
        output = rows.map(([w, n], i) => `${String(i + 1).padStart(3)}. ${w.padEnd(width)}  ${String(n).padStart(5)}  ${pct(n).padStart(5)}%`).join('\n');
      }
    }
    const minutes = Math.max(1, Math.round(total / 230));
    return { output, info: `${total} words · ${entries.length} distinct · ~${minutes} min read` };
  },
};

export default tool;
