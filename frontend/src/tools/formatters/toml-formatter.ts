import { parse, stringify } from 'smol-toml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const tomlFormatterTool: TextToolDefinition = {
  id: 'toml-formatter',
  name: 'TOML Formatter & Validator',
  category: 'Code Formatters',
  description: 'Format and validate TOML configuration files.',
  keywords: ['TOML Pretty Print & Validate', 'toml formatter', 'toml', 'pretty', 'beautify', 'format', 'validate', 'config', 'cargo', 'pyproject'],
  kind: 'text',
  inputPlaceholder: 'Paste TOML here, e.g. [package]\nname = "app"',
  outputPlaceholder: 'Formatted TOML will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const parsed = parse(trimmed);
      const output = stringify(parsed).trimEnd();
      return {
        output,
        info: `Valid TOML (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid TOML syntax.';
      return {
        output: '',
        error: `Could not parse TOML: ${detail}`,
      };
    }
  },
};

export default tomlFormatterTool;
