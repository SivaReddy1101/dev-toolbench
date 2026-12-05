import type { TextToolDefinition, ToolOptionValues } from '../types';

function unescapeDelimiter(delimiter: string): string {
  return delimiter.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
}

const lineSplitterTool: TextToolDefinition = {
  id: 'line-splitter',
  name: 'Line Splitter & Joiner',
  category: 'Text Editing',
  description: 'Split text into lines by a delimiter or join lines together with a delimiter.',
  keywords: ['Split Text into Lines / Join Lines', 'line splitter & joiner', 'split', 'join', 'lines', 'delimiter', 'csv', 'comma'],
  kind: 'text',
  inputPlaceholder: 'Enter delimited text or lines...',
  outputPlaceholder: 'Result will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'split',
      choices: [
        { value: 'split', label: 'Split into lines' },
        { value: 'join', label: 'Join lines' },
      ],
    },
    {
      id: 'delimiter',
      label: 'Delimiter (supports \\t, \\n)',
      type: 'text',
      defaultValue: ',',
      placeholder: ',',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode = options.mode === 'join' ? 'join' : 'split';
    const rawDelimiter = typeof options.delimiter === 'string' ? options.delimiter : ',';
    const delimiter = unescapeDelimiter(rawDelimiter);

    if (mode === 'split') {
      const parts = delimiter === '' ? Array.from(input) : input.split(delimiter);
      return {
        output: parts.join('\n'),
        info: `Split into ${parts.length} line${parts.length === 1 ? '' : 's'}`,
      };
    }

    const lines = input.split(/\r?\n/);
    return {
      output: lines.join(delimiter),
      info: `Joined ${lines.length} line${lines.length === 1 ? '' : 's'}`,
    };
  },
};

export default lineSplitterTool;
