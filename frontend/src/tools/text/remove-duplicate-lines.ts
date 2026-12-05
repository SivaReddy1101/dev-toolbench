import type { TextToolDefinition, ToolOptionValues } from '../types';

type Mode = 'keep-first' | 'keep-last' | 'unique-only' | 'duplicates-only';

const removeDuplicateLinesTool: TextToolDefinition = {
  id: 'remove-duplicate-lines',
  name: 'Duplicate Line Remover',
  category: 'Text Editing',
  description:
    'Remove repeated lines keeping the first or last copy, or list only lines that appear once or only the duplicated ones.',
  keywords: ['Remove Duplicate Lines', 'duplicate', 'dedupe', 'unique', 'distinct', 'lines', 'remove', 'repeated'],
  kind: 'text',
  inputPlaceholder: 'Paste lines here...',
  outputPlaceholder: 'Unique lines will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Keep',
      type: 'select',
      defaultValue: 'keep-first',
      choices: [
        { value: 'keep-first', label: 'First copy of each line' },
        { value: 'keep-last', label: 'Last copy of each line' },
        { value: 'unique-only', label: 'Only lines that appear once' },
        { value: 'duplicates-only', label: 'Only the duplicated lines (once each)' },
      ],
    },
    { id: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: true },
    { id: 'trimLines', label: 'Trim whitespace', type: 'boolean', defaultValue: false },
    { id: 'ignoreEmpty', label: 'Drop empty lines', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const caseSensitive = options.caseSensitive !== false;
    const trimLines = Boolean(options.trimLines);
    const ignoreEmpty = Boolean(options.ignoreEmpty);
    const mode = (typeof options.mode === 'string' ? options.mode : 'keep-first') as Mode;
    let lines = input.split(/\r?\n/).map((l) => (trimLines ? l.trim() : l));
    if (ignoreEmpty) lines = lines.filter((l) => l.trim() !== '');

    const keyOf = (l: string) => (caseSensitive ? l : l.toLowerCase());
    const counts = new Map<string, number>();
    for (const l of lines) counts.set(keyOf(l), (counts.get(keyOf(l)) ?? 0) + 1);

    let result: string[];
    if (mode === 'keep-last') {
      const seen = new Set<string>();
      result = [];
      for (let i = lines.length - 1; i >= 0; i--) {
        const k = keyOf(lines[i]);
        if (!seen.has(k)) {
          seen.add(k);
          result.unshift(lines[i]);
        }
      }
    } else if (mode === 'unique-only') {
      result = lines.filter((l) => counts.get(keyOf(l)) === 1);
    } else {
      const seen = new Set<string>();
      result = [];
      for (const l of lines) {
        const k = keyOf(l);
        if (seen.has(k)) continue;
        if (mode === 'duplicates-only' && (counts.get(k) ?? 0) < 2) continue;
        seen.add(k);
        result.push(l);
      }
    }

    const removed = lines.length - result.length;
    return {
      output: result.join('\n'),
      info: `${result.length} line${result.length === 1 ? '' : 's'} kept, ${removed} removed`,
    };
  },
};

export default removeDuplicateLinesTool;
