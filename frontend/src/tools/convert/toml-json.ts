import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const tomlJsonTool: TextToolDefinition = {
  id: 'toml-json',
  name: 'TOML to JSON Converter',
  category: 'Data Conversion',
  description: 'Convert between TOML and JSON formats.',
  keywords: ['TOML ↔ JSON', 'toml', 'json', 'convert', 'cargo', 'pyproject'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'toml-to-json',
      choices: [
        { value: 'toml-to-json', label: 'TOML → JSON' },
        { value: 'json-to-toml', label: 'JSON → TOML' },
      ],
    },
    {
      id: 'indent',
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: 'name = "app"\n[database]\nport = 5432',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter TOML or JSON input.' };
    }

    const mode = String(options.mode ?? 'toml-to-json');
    const indent = Number(options.indent ?? 2);

    try {
      if (mode === 'toml-to-json') {
        const parsed = parseToml(trimmed);
        return { output: JSON.stringify(parsed, null, indent) };
      } else {
        const parsed: unknown = JSON.parse(trimmed);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return {
            output: '',
            error: 'JSON input must be an object at the root level to convert to TOML.',
          };
        }
        return { output: stringifyToml(parsed as Record<string, unknown>).trimEnd() };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between TOML and JSON.',
      };
    }
  },
};

export default tomlJsonTool;
