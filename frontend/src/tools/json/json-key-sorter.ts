import type { TextToolDefinition, ToolOptionValues } from '../types';

function sortKeysRecursive(value: unknown, desc: boolean): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortKeysRecursive(item, desc));
  }
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort((a, b) =>
      desc ? b.localeCompare(a) : a.localeCompare(b),
    );
    const sorted: Record<string, unknown> = {};
    for (const key of keys) {
      sorted[key] = sortKeysRecursive(obj[key], desc);
    }
    return sorted;
  }
  return value;
}

const jsonKeySorterTool: TextToolDefinition = {
  id: 'json-key-sorter',
  name: 'JSON Key Sorter',
  category: 'JSON Tools',
  description: 'Recursively sort all object keys in JSON ascending or descending.',
  keywords: ['Sort JSON Keys A→Z', 'json key sorter', 'json', 'sort', 'keys', 'alphabetical', 'order', 'asc', 'desc'],
  kind: 'text',
  inputPlaceholder: 'Paste JSON here, e.g. {"z":1,"a":{"d":2,"c":3}}',
  outputPlaceholder: 'Sorted JSON will appear here...',
  options: [
    {
      id: 'order',
      label: 'Sort order',
      type: 'select',
      defaultValue: 'asc',
      choices: [
        { value: 'asc', label: 'Ascending (A → Z)' },
        { value: 'desc', label: 'Descending (Z → A)' },
      ],
    },
    {
      id: 'indent',
      label: 'Indent',
      type: 'select',
      defaultValue: '2',
      choices: [
        { value: '2', label: '2 spaces' },
        { value: '4', label: '4 spaces' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return {
        output: '',
        error: `Could not parse JSON: ${detail}`,
      };
    }

    const desc = options.order === 'desc';
    const indent = options.indent === '4' ? 4 : 2;
    const sorted = sortKeysRecursive(parsed, desc);
    const output = JSON.stringify(sorted, null, indent);

    return {
      output,
      info: `Sorted keys (${desc ? 'descending' : 'ascending'})`,
    };
  },
};

export default jsonKeySorterTool;
