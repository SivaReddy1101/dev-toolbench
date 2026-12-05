import type { TextToolDefinition, ToolOptionValues } from '../types';

function unescapeSeparator(sep: string): string {
  return sep.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
}

const textRepeaterTool: TextToolDefinition = {
  id: 'text-repeater',
  name: 'Text Repeater',
  category: 'Text Editing',
  description: 'Repeat input text N times with an optional separator.',
  keywords: ['Repeat Text', 'text repeater', 'repeat', 'multiply', 'duplicate', 'text', 'times'],
  kind: 'text',
  inputPlaceholder: 'Enter text to repeat...',
  outputPlaceholder: 'Repeated text will appear here...',
  options: [
    {
      id: 'count',
      label: 'Repeat count',
      type: 'number',
      defaultValue: 3,
      min: 1,
      max: 10000,
      step: 1,
    },
    {
      id: 'separator',
      label: 'Separator (supports \\n, \\t)',
      type: 'text',
      defaultValue: '\\n',
      placeholder: '\\n or , ',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const rawCount = Number(options.count ?? 3);
    if (!Number.isFinite(rawCount) || rawCount < 1 || rawCount > 10000) {
      return {
        output: '',
        error: 'Repeat count must be a number between 1 and 10,000.',
      };
    }

    const count = Math.floor(rawCount);
    const rawSep = typeof options.separator === 'string' ? options.separator : '';
    const separator = unescapeSeparator(rawSep);

    const output = Array.from({ length: count }, () => input).join(separator);
    return {
      output,
      info: `Repeated ${count} time${count === 1 ? '' : 's'}`,
    };
  },
};

export default textRepeaterTool;
