import { parse, stringify } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

const yamlFormatterTool: TextToolDefinition = {
  id: 'yaml-formatter',
  name: 'YAML Formatter & Validator',
  category: 'Code Formatters',
  description: 'Format, validate, and optionally sort keys in YAML documents.',
  keywords: ['YAML Pretty Print & Validate', 'yaml formatter', 'yaml', 'yml', 'pretty', 'beautify', 'format', 'validate', 'lint', 'sort'],
  kind: 'text',
  inputPlaceholder: 'Paste YAML here, e.g. name: app\nversion: 1.0.0',
  outputPlaceholder: 'Formatted YAML will appear here...',
  options: [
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
    {
      id: 'sortKeys',
      label: 'Sort keys',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const parsed = parse(trimmed);
      const value = options.sortKeys ? sortKeysDeep(parsed) : parsed;
      const indent = options.indent === '4' ? 4 : 2;
      const output = stringify(value, { indent }).trimEnd();

      return {
        output,
        info: `Valid YAML (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid YAML syntax.';
      return {
        output: '',
        error: `Could not parse YAML: ${detail}`,
      };
    }
  },
};

export default yamlFormatterTool;
