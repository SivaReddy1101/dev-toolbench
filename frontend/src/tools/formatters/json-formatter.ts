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

const jsonFormatterTool: TextToolDefinition = {
  id: 'json-formatter',
  name: 'JSON Formatter & Validator',
  category: 'JSON Tools',
  description: 'Format, minify, validate, and sort keys in JSON text.',
  keywords: ['JSON Pretty Print / Beautify, Minify & Validate', 'json formatter', 'pretty json', 'json beautifier', 'json viewer', 'pretty print', 'json', 'format', 'pretty', 'minify', 'validate', 'beautify', 'lint'],
  kind: 'text',
  inputPlaceholder: 'Paste JSON here, e.g. {"hello":"world","items":[1,2,3]}',
  outputPlaceholder: 'Formatted JSON will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'format',
      choices: [
        { value: 'format', label: 'Format (pretty)' },
        { value: 'minify', label: 'Minify' },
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

    const value = options.sortKeys ? sortKeysDeep(parsed) : parsed;
    const mode = options.mode === 'minify' ? 'minify' : 'format';

    if (mode === 'minify') {
      const output = JSON.stringify(value);
      return { output, info: `Valid JSON (${output.length} chars)` };
    }

    const indent =
      options.indent === 'tab' ? '\t' : options.indent === '4' ? 4 : 2;
    const output = JSON.stringify(value, null, indent);
    return {
      output,
      info: `Valid JSON (${output.split('\n').length} lines)`,
    };
  },
};

export default jsonFormatterTool;
