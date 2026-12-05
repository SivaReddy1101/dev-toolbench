import type { TextToolDefinition, ToolOptionValues } from '../types';

const jsonEscapeTool: TextToolDefinition = {
  id: 'json-escape',
  name: 'JSON String Escape & Unescape',
  category: 'JSON Tools',
  description: 'Escape raw text for use inside a JSON string, or unescape a JSON-escaped string.',
  keywords: ['JSON String Escape / Unescape', 'json', 'escape', 'unescape', 'string', 'quotes', 'newlines'],
  kind: 'text',
  inputPlaceholder: 'Paste text to escape or JSON-escaped string to unescape...',
  outputPlaceholder: 'Escaped or unescaped text will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'escape',
      choices: [
        { value: 'escape', label: 'Escape for JSON' },
        { value: 'unescape', label: 'Unescape JSON string' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode = options.mode === 'unescape' ? 'unescape' : 'escape';

    if (mode === 'escape') {
      const escaped = JSON.stringify(input).slice(1, -1);
      return {
        output: escaped,
        info: `Escaped (${escaped.length} chars)`,
      };
    }

    const trimmed = input.trim();
    try {
      let unescaped: unknown;
      if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
        unescaped = JSON.parse(trimmed);
      } else {
        unescaped = JSON.parse(`"${input.replace(/\r?\n/g, '\\n')}"`);
      }

      if (typeof unescaped !== 'string') {
        return {
          output: '',
          error: 'Input did not unescape to a JSON string.',
        };
      }

      return {
        output: unescaped,
        info: `Unescaped (${unescaped.length} chars)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid escape sequence.';
      return {
        output: '',
        error: `Could not unescape JSON string: ${detail}`,
      };
    }
  },
};

export default jsonEscapeTool;
