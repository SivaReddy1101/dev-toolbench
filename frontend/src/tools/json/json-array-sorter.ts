import type { TextToolDefinition, ToolOptionValues } from '../types';

function getByDotPath(item: unknown, path: string): unknown {
  const parts = path.split('.').filter(Boolean);
  let current: unknown = item;
  for (const part of parts) {
    if (current !== null && typeof current === 'object' && !Array.isArray(current)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;

  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b);
  }

  return String(a).localeCompare(String(b));
}

const jsonArraySorterTool: TextToolDefinition = {
  id: 'json-array-sorter',
  name: 'JSON Array Sorter',
  category: 'JSON Tools',
  description: 'Sort a JSON array by element value or by an object property.',
  keywords: ['Sort a JSON Array', 'json array sorter', 'json', 'array', 'sort', 'order', 'property', 'asc', 'desc'],
  kind: 'text',
  inputPlaceholder: 'Paste a JSON array, e.g. [{"name":"Bob","age":30},{"name":"Alice","age":25}]',
  outputPlaceholder: 'Sorted JSON array will appear here...',
  options: [
    {
      id: 'sortKey',
      label: 'Sort key (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. age or user.name (leave empty for values)',
    },
    {
      id: 'order',
      label: 'Order',
      type: 'select',
      defaultValue: 'asc',
      choices: [
        { value: 'asc', label: 'Ascending' },
        { value: 'desc', label: 'Descending' },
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

    if (!Array.isArray(parsed)) {
      return {
        output: '',
        error: 'Input JSON must be an array.',
      };
    }

    const sortKey = String(options.sortKey ?? '').trim();
    const desc = options.order === 'desc';
    const indent = options.indent === '4' ? 4 : 2;

    const sorted = [...parsed].sort((a, b) => {
      const valA = sortKey ? getByDotPath(a, sortKey) : a;
      const valB = sortKey ? getByDotPath(b, sortKey) : b;
      const cmp = compareValues(valA, valB);
      return desc ? -cmp : cmp;
    });

    const output = JSON.stringify(sorted, null, indent);
    return {
      output,
      info: `Sorted ${sorted.length} ${sorted.length === 1 ? 'item' : 'items'}`,
    };
  },
};

export default jsonArraySorterTool;
