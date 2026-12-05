import type { TextToolDefinition, ToolOptionValues } from '../types';

const tabsSpacesTool: TextToolDefinition = {
  id: 'tabs-spaces',
  name: 'Tabs & Spaces Converter',
  category: 'Text Editing',
  description: 'Convert tabs to spaces or spaces to tabs using a configurable tab size.',
  keywords: ['Tabs ↔ Spaces', 'tabs & spaces converter', 'tabs', 'spaces', 'indent', 'indentation', 'convert'],
  kind: 'text',
  inputPlaceholder: 'Paste indented text here...',
  outputPlaceholder: 'Converted text will appear here...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'tabs-to-spaces',
      choices: [
        { value: 'tabs-to-spaces', label: 'Tabs → Spaces' },
        { value: 'spaces-to-tabs', label: 'Spaces → Tabs' },
      ],
    },
    {
      id: 'size',
      label: 'Tab size (spaces)',
      type: 'number',
      defaultValue: 2,
      min: 1,
      max: 16,
      step: 1,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const rawSize = Number(options.size ?? 2);
    if (!Number.isFinite(rawSize) || rawSize < 1 || rawSize > 16) {
      return {
        output: '',
        error: 'Tab size must be between 1 and 16.',
      };
    }

    const size = Math.floor(rawSize);
    const direction =
      options.direction === 'spaces-to-tabs' ? 'spaces-to-tabs' : 'tabs-to-spaces';

    if (direction === 'tabs-to-spaces') {
      return { output: input.replace(/\t/g, ' '.repeat(size)) };
    }

    const pattern = new RegExp(' '.repeat(size), 'g');
    return { output: input.replace(pattern, '\t') };
  },
};

export default tabsSpacesTool;
