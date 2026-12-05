import type { TextToolDefinition, ToolOptionValues } from '../types';

function collectKeysAndPaths(
  value: unknown,
  prefix: string,
  keys: Set<string>,
  paths: Set<string>,
): void {
  if (Array.isArray(value)) {
    const arrayPath = prefix ? `${prefix}[]` : '[]';
    for (const item of value) {
      collectKeysAndPaths(item, arrayPath, keys, paths);
    }
    return;
  }

  if (value !== null && typeof value === 'object') {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      keys.add(key);
      const nextPath = prefix ? `${prefix}.${key}` : key;
      paths.add(nextPath);
      collectKeysAndPaths(val, nextPath, keys, paths);
    }
  }
}

const jsonKeyExtractorTool: TextToolDefinition = {
  id: 'json-key-extractor',
  name: 'JSON Key & Path Lister',
  category: 'JSON Tools',
  description: 'Extract all unique keys or dot-paths from a JSON document.',
  keywords: ['List All Keys / Paths in JSON', 'json key extractor', 'json', 'keys', 'paths', 'extract', 'dot-path', 'schema'],
  kind: 'text',
  inputPlaceholder: 'Paste JSON here...',
  outputPlaceholder: 'Extracted keys or paths will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Extract',
      type: 'select',
      defaultValue: 'paths',
      choices: [
        { value: 'paths', label: 'Dot-paths (e.g. user.name)' },
        { value: 'keys', label: 'Unique key names' },
      ],
    },
    {
      id: 'sort',
      label: 'Sort alphabetically',
      type: 'boolean',
      defaultValue: true,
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

    const keys = new Set<string>();
    const paths = new Set<string>();
    collectKeysAndPaths(parsed, '', keys, paths);

    const mode = options.mode === 'keys' ? 'keys' : 'paths';
    const items = Array.from(mode === 'keys' ? keys : paths);
    if (options.sort !== false) {
      items.sort((a, b) => a.localeCompare(b));
    }

    return {
      output: items.join('\n'),
      info: `${items.length} unique ${mode === 'keys' ? 'keys' : 'paths'}`,
    };
  },
};

export default jsonKeyExtractorTool;
