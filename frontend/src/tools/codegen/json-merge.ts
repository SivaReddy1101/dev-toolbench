import type { TextToolDefinition, ToolOptionValues } from '../types';

type ArrayStrategy = 'replace' | 'concat' | 'unique';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function deepMergeValue(
  target: unknown,
  source: unknown,
  arrayStrategy: ArrayStrategy,
): unknown {
  if (isPlainObject(target) && isPlainObject(source)) {
    const result: Record<string, unknown> = { ...target };
    for (const [key, srcVal] of Object.entries(source)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(result, key)) {
        result[key] = deepMergeValue(result[key], srcVal, arrayStrategy);
      } else {
        result[key] = srcVal;
      }
    }
    return result;
  }

  if (Array.isArray(target) && Array.isArray(source)) {
    if (arrayStrategy === 'concat') {
      return [...target, ...source];
    }
    if (arrayStrategy === 'unique') {
      const combined = [...target, ...source];
      const seen = new Set<string>();
      return combined.filter((item) => {
        const key = JSON.stringify(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    return source;
  }

  return source;
}

const jsonMergeTool: TextToolDefinition = {
  id: 'json-merge',
  name: 'JSON Merger',
  category: 'JSON Tools',
  description: 'Deep-merge two or more JSON objects separated by "---" or provided as a JSON array.',
  keywords: ['Merge Two JSON Objects', 'json deep merge', 'json', 'merge', 'deep merge', 'combine', 'objects', 'diff'],
  kind: 'text',
  inputLabel: 'JSON Documents (separated by --- or JSON array)',
  outputLabel: 'Merged JSON',
  inputPlaceholder:
    '{\n  "a": 1,\n  "nested": { "x": 10 }\n}\n---\n{\n  "b": 2,\n  "nested": { "y": 20 }\n}',
  outputPlaceholder: 'Merged JSON will appear here...',
  options: [
    {
      id: 'arrayStrategy',
      label: 'Array Merge Strategy',
      type: 'select',
      defaultValue: 'replace',
      choices: [
        { value: 'replace', label: 'Replace (override)' },
        { value: 'concat', label: 'Concatenate' },
        { value: 'unique', label: 'Concatenate (deduplicate)' },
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
        { value: 'tab', label: 'Tab' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const arrayStrategy: ArrayStrategy =
      options.arrayStrategy === 'concat' || options.arrayStrategy === 'unique'
        ? options.arrayStrategy
        : 'replace';
    const indent = options.indent === 'tab' ? '\t' : options.indent === '4' ? 4 : 2;

    try {
      const hasSeparator = /^\s*---\s*$/m.test(trimmed);
      let docs: unknown[];

      if (hasSeparator) {
        const parts = trimmed
          .split(/^\s*---\s*$/m)
          .map((p) => p.trim())
          .filter((p) => p.length > 0);
        if (parts.length < 2) {
          return {
            output: '',
            error: 'Provide at least two JSON objects separated by "---".',
          };
        }
        docs = parts.map((part, idx) => {
          try {
            return JSON.parse(part);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Invalid JSON';
            throw new Error(`Document #${idx + 1} is invalid JSON: ${msg}`);
          }
        });
      } else {
        let parsed: unknown;
        try {
          parsed = JSON.parse(trimmed);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Invalid JSON';
          return { output: '', error: `Could not parse JSON: ${msg}` };
        }
        if (!Array.isArray(parsed)) {
          return {
            output: '',
            error: 'Provide two JSON objects separated by "---" or a JSON array of objects.',
          };
        }
        if (parsed.length === 0) {
          return { output: '', error: 'JSON array must contain at least one object to merge.' };
        }
        docs = parsed;
      }

      for (let i = 0; i < docs.length; i++) {
        if (!isPlainObject(docs[i])) {
          return {
            output: '',
            error: `Item #${i + 1} is not a JSON object. Only JSON objects can be deep-merged.`,
          };
        }
      }

      let merged: unknown = docs[0];
      for (let i = 1; i < docs.length; i++) {
        merged = deepMergeValue(merged, docs[i], arrayStrategy);
      }

      return {
        output: JSON.stringify(merged, null, indent),
        info: `Merged ${docs.length} JSON object${docs.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return { output: '', error: detail };
    }
  },
};

export default jsonMergeTool;
