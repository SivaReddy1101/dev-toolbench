import type { TextToolDefinition, ToolOptionValues } from '../types';

type ReverseMode = 'chars' | 'words' | 'lines';

const reverseTextTool: TextToolDefinition = {
  id: 'reverse-text',
  name: 'Text Reverser',
  category: 'Text Editing',
  description: 'Reverse characters, words, or lines in text.',
  keywords: ['Reverse Text', 'reverse', 'flip', 'backwards', 'characters', 'words', 'lines'],
  kind: 'text',
  inputPlaceholder: 'Enter text to reverse...',
  outputPlaceholder: 'Reversed text will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'chars',
      choices: [
        { value: 'chars', label: 'Characters' },
        { value: 'words', label: 'Words' },
        { value: 'lines', label: 'Lines' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode = (options.mode as ReverseMode) || 'chars';

    if (mode === 'lines') {
      const lines = input.split(/\r?\n/);
      return { output: lines.reverse().join('\n') };
    }

    if (mode === 'words') {
      const reversed = input
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          return trimmed ? trimmed.split(/\s+/).reverse().join(' ') : '';
        })
        .join('\n');
      return { output: reversed };
    }

    return { output: Array.from(input).reverse().join('') };
  },
};

export default reverseTextTool;
