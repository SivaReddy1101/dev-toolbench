import type { TextToolDefinition, ToolOptionValues } from '../types';

const jsonlToArrayTool: TextToolDefinition = {
  id: 'jsonl-to-array',
  name: 'JSON Lines to JSON Array',
  category: 'JSON Tools',
  description: 'Convert JSON Lines (NDJSON) to a JSON array, or convert a JSON array to JSON Lines.',
  keywords: ['JSON Lines → JSON Array', 'jsonl to array', 'jsonl', 'ndjson', 'json', 'array', 'convert', 'lines'],
  kind: 'text',
  inputPlaceholder: 'Paste JSONL lines or a JSON array here...',
  outputPlaceholder: 'Converted output will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'jsonl-to-array',
      choices: [
        { value: 'jsonl-to-array', label: 'JSONL → JSON Array' },
        { value: 'array-to-jsonl', label: 'JSON Array → JSONL' },
      ],
    },
    {
      id: 'indent', showWhen: { option: 'mode', is: ['jsonl-to-array'] },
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

    const mode =
      options.mode === 'array-to-jsonl' ? 'array-to-jsonl' : 'jsonl-to-array';

    if (mode === 'array-to-jsonl') {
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
          error: 'Input must be a JSON array when converting to JSONL.',
        };
      }

      const lines = parsed.map((item) => JSON.stringify(item));
      return {
        output: lines.join('\n'),
        info: `Converted ${lines.length} ${lines.length === 1 ? 'item' : 'items'} to JSONL`,
      };
    }

    const rawLines = input.split(/\r?\n/);
    const items: unknown[] = [];

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i].trim();
      if (!line) {
        continue;
      }
      try {
        items.push(JSON.parse(line));
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Invalid JSON.';
        return {
          output: '',
          error: `Invalid JSON at line ${i + 1}: ${detail}`,
        };
      }
    }

    const indent = options.indent === '4' ? 4 : 2;
    const output = JSON.stringify(items, null, indent);
    return {
      output,
      info: `Converted ${items.length} JSONL ${items.length === 1 ? 'line' : 'lines'}`,
    };
  },
};

export default jsonlToArrayTool;
