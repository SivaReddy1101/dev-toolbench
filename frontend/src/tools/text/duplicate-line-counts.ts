import type { TextToolDefinition, ToolOptionValues } from '../types';

interface LineEntry {
  display: string;
  count: number;
}

const duplicateLineCountsTool: TextToolDefinition = {
  id: 'duplicate-line-counts',
  name: 'Repeated Line Counter',
  category: 'Text Analysis & Compare',
  description: 'Find duplicate lines and display their occurrence counts sorted by frequency.',
  keywords: ['Count Repeated Lines', 'duplicate line counts', 'duplicate', 'count', 'frequency', 'occurrences', 'lines'],
  kind: 'text',
  allowSwap: false,
  inputPlaceholder: 'Paste lines to count duplicates...',
  outputPlaceholder: 'Duplicate line counts will appear here...',
  options: [
    {
      id: 'caseSensitive',
      label: 'Case sensitive',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'onlyDuplicates',
      label: 'Show only lines appearing more than once',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const caseSensitive = options.caseSensitive !== false;
    const onlyDuplicates = options.onlyDuplicates !== false;
    const lines = input.split(/\r?\n/);
    const map = new Map<string, LineEntry>();

    for (const line of lines) {
      const key = caseSensitive ? line : line.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count++;
      } else {
        map.set(key, { display: line, count: 1 });
      }
    }

    const entries = Array.from(map.values())
      .filter((entry) => (onlyDuplicates ? entry.count > 1 : true))
      .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display));

    if (entries.length === 0) {
      return {
        output: '',
        info: 'No duplicate lines found.',
      };
    }

    const output = entries.map((e) => `${e.count}× ${e.display}`).join('\n');
    return {
      output,
      info: `Found ${entries.length} matching line${entries.length === 1 ? '' : 's'}`,
    };
  },
};

export default duplicateLineCountsTool;
