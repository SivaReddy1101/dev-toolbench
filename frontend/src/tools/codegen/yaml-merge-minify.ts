import { parseAllDocuments, stringify } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

type YamlMode = 'merge' | 'diff' | 'minify';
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

interface DiffSummary {
  added: string[];
  removed: string[];
  changed: string[];
  unchangedCount: number;
}

function computeDiff(a: unknown, b: unknown, prefix: string, out: DiffSummary): void {
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of Array.from(keys).sort()) {
      const path = prefix ? `${prefix}.${key}` : key;
      const inA = Object.prototype.hasOwnProperty.call(a, key);
      const inB = Object.prototype.hasOwnProperty.call(b, key);
      if (!inA && inB) {
        out.added.push(`+ ${path}: ${JSON.stringify(b[key])}`);
      } else if (inA && !inB) {
        out.removed.push(`- ${path}: ${JSON.stringify(a[key])}`);
      } else {
        computeDiff(a[key], b[key], path, out);
      }
    }
    return;
  }

  if (JSON.stringify(a) === JSON.stringify(b)) {
    out.unchangedCount++;
  } else {
    const label = prefix || '(root)';
    out.changed.push(`~ ${label}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  }
}

const yamlMergeMinifyTool: TextToolDefinition = {
  id: 'yaml-merge-minify',
  name: 'YAML Merge, Compare & Minify',
  category: 'Code Generation',
  description: 'Deep-merge multi-document YAML, summarize diffs between two YAML docs, or minify YAML.',
  keywords: ['yaml merge / diff / minify', 'yaml', 'merge', 'diff', 'minify', 'multi-document', 'flow'],
  kind: 'text',
  inputLabel: 'YAML Input (separate multiple docs with ---)',
  outputLabel: 'Output',
  inputPlaceholder: 'name: app\nport: 3000\n---\nport: 8080\nenv: prod',
  outputPlaceholder: 'Merged, diffed, or minified YAML will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'merge',
      choices: [
        { value: 'merge', label: 'Merge Documents' },
        { value: 'diff', label: 'Diff Summary (Doc 1 vs Doc 2)' },
        { value: 'minify', label: 'Minify (Flow Style)' },
      ],
    },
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
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const mode: YamlMode =
      options.mode === 'diff' || options.mode === 'minify' ? options.mode : 'merge';
    const arrayStrategy: ArrayStrategy =
      options.arrayStrategy === 'concat' || options.arrayStrategy === 'unique'
        ? options.arrayStrategy
        : 'replace';

    try {
      const docs = parseAllDocuments(trimmed);
      if (docs.length === 0) {
        return { output: '', error: 'No YAML documents found.' };
      }

      for (let i = 0; i < docs.length; i++) {
        if (docs[i].errors.length > 0) {
          return {
            output: '',
            error: `YAML syntax error in document #${i + 1}: ${docs[i].errors[0].message}`,
          };
        }
      }

      const values = docs.map((d) => d.toJS() as unknown);

      if (mode === 'minify') {
        const minifiedDocs = values.map((v) =>
          stringify(v, { collectionStyle: 'flow', lineWidth: 0 }).trim(),
        );
        return {
          output: minifiedDocs.join('\n---\n'),
          info: `Minified ${values.length} YAML document${values.length === 1 ? '' : 's'}`,
        };
      }

      if (mode === 'diff') {
        if (values.length < 2) {
          return {
            output: '',
            error: 'Diff mode requires at least two YAML documents separated by "---".',
          };
        }
        const summary: DiffSummary = {
          added: [],
          removed: [],
          changed: [],
          unchangedCount: 0,
        };
        computeDiff(values[0], values[1], '', summary);

        const lines: string[] = [
          `Summary: ${summary.added.length} added, ${summary.removed.length} removed, ${summary.changed.length} changed, ${summary.unchangedCount} unchanged`,
        ];
        if (summary.added.length > 0) {
          lines.push('', 'Added:', ...summary.added);
        }
        if (summary.removed.length > 0) {
          lines.push('', 'Removed:', ...summary.removed);
        }
        if (summary.changed.length > 0) {
          lines.push('', 'Changed:', ...summary.changed);
        }
        return {
          output: lines.join('\n'),
          info: `Compared 2 YAML documents`,
        };
      }

      // Merge mode
      let merged = values[0];
      for (let i = 1; i < values.length; i++) {
        merged = deepMergeValue(merged, values[i], arrayStrategy);
      }

      return {
        output: stringify(merged).trimEnd(),
        info: `Merged ${values.length} YAML document${values.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected YAML error.';
      return { output: '', error: `Could not process YAML: ${detail}` };
    }
  },
};

export default yamlMergeMinifyTool;
