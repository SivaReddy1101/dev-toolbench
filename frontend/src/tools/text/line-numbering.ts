import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const lineNumberingTool: TextToolDefinition = {
  id: 'line-numbering',
  name: 'Line Number Adder',
  category: 'Text Editing',
  description: 'Add or remove line numbers with a custom starting number and separator.',
  keywords: ['Add Line Numbers', 'line numbering', 'line', 'number', 'numbering', 'prefix', 'remove'],
  kind: 'text',
  inputPlaceholder: 'Paste lines here...',
  outputPlaceholder: 'Numbered lines will appear here...',
  options: [
    {
      id: 'action',
      label: 'Action',
      type: 'select',
      defaultValue: 'add',
      choices: [
        { value: 'add', label: 'Add line numbers' },
        { value: 'remove', label: 'Remove line numbers' },
      ],
    },
    {
      id: 'startAt',
      label: 'Start at',
      type: 'number',
      defaultValue: 1,
      min: 0,
      step: 1,
    },
    {
      id: 'separator',
      label: 'Separator',
      type: 'text',
      defaultValue: '. ',
      placeholder: '. ',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const action = options.action === 'remove' ? 'remove' : 'add';
    const rawStart = Number(options.startAt ?? 1);
    const startAt = Number.isFinite(rawStart) ? Math.floor(rawStart) : 1;
    const separator = typeof options.separator === 'string' ? options.separator : '. ';
    const lines = input.split(/\r?\n/);

    if (action === 'add') {
      const output = lines
        .map((line, index) => `${startAt + index}${separator}${line}`)
        .join('\n');
      return { output, info: `Numbered ${lines.length} line${lines.length === 1 ? '' : 's'}` };
    }

    const pattern = separator
      ? new RegExp(`^\\s*\\d+${escapeRegExp(separator)}`)
      : /^\s*\d+/;
    const output = lines.map((line) => line.replace(pattern, '')).join('\n');
    return { output };
  },
};

export default lineNumberingTool;
