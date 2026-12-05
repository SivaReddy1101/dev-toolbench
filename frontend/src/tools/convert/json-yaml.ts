import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const jsonYamlTool: TextToolDefinition = {
  id: 'json-yaml',
  name: 'JSON to YAML Converter',
  category: 'Data Conversion',
  description: 'Convert between JSON and YAML formats.',
  keywords: ['JSON ↔ YAML', 'json', 'yaml', 'yml', 'convert', 'config'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'json-to-yaml',
      choices: [
        { value: 'json-to-yaml', label: 'JSON → YAML' },
        { value: 'yaml-to-json', label: 'YAML → JSON' },
      ],
    },
    {
      id: 'indent',
      label: 'Indent Spaces',
      type: 'number',
      defaultValue: 2,
      min: 1,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: '{"name":"Dev Toolbench","version":1}',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter JSON or YAML input.' };
    }

    const mode = String(options.mode ?? 'json-to-yaml');
    const indent = Number(options.indent ?? 2);

    try {
      if (mode === 'json-to-yaml') {
        const parsed: unknown = JSON.parse(trimmed);
        return { output: stringifyYaml(parsed, { indent }).trimEnd() };
      } else {
        const parsed: unknown = parseYaml(trimmed);
        return { output: JSON.stringify(parsed, null, indent) };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between JSON and YAML.',
      };
    }
  },
};

export default jsonYamlTool;
