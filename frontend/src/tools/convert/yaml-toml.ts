import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const yamlTomlTool: TextToolDefinition = {
  id: 'yaml-toml',
  name: 'YAML to TOML Converter',
  category: 'Data Conversion',
  description: 'Convert between YAML and TOML configuration formats.',
  keywords: ['YAML ↔ TOML', 'yaml', 'yml', 'toml', 'convert', 'config'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'yaml-to-toml',
      choices: [
        { value: 'yaml-to-toml', label: 'YAML → TOML' },
        { value: 'toml-to-yaml', label: 'TOML → YAML' },
      ],
    },
    {
      id: 'indent', showWhen: { option: 'mode', is: ['toml-to-yaml'] },
      label: 'YAML Indent',
      type: 'number',
      defaultValue: 2,
      min: 1,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: 'title: Example\nserver:\n  port: 8080',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter YAML or TOML input.' };
    }

    const mode = String(options.mode ?? 'yaml-to-toml');
    const indent = Number(options.indent ?? 2);

    try {
      if (mode === 'yaml-to-toml') {
        const parsed: unknown = parseYaml(trimmed);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return {
            output: '',
            error: 'TOML requires a key-value table (object) at the root level.',
          };
        }
        return { output: stringifyToml(parsed as Record<string, unknown>).trimEnd() };
      } else {
        const parsed = parseToml(trimmed);
        return { output: stringifyYaml(parsed, { indent }).trimEnd() };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between YAML and TOML.',
      };
    }
  },
};

export default yamlTomlTool;
