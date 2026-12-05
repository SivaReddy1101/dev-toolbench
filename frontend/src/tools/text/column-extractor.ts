import type { TextToolDefinition, ToolOptionValues } from '../types';

const columnExtractorTool: TextToolDefinition = {
  id: 'column-extractor',
  name: 'Column Extractor',
  category: 'Text Editing',
  description: 'Extract a specific 1-based column from delimited text.',
  keywords: ['Pick Columns from Text / CSV', 'column extractor', 'column', 'extract', 'csv', 'tsv', 'delimiter', 'cut', 'field'],
  kind: 'text',
  inputPlaceholder: 'Paste delimited rows, e.g. alice,30,eng',
  outputPlaceholder: 'Extracted column values will appear here...',
  options: [
    {
      id: 'delimiter',
      label: 'Delimiter (supports \\t)',
      type: 'text',
      defaultValue: ',',
      placeholder: ',',
    },
    {
      id: 'column',
      label: 'Column (1-based)',
      type: 'number',
      defaultValue: 1,
      min: 1,
      step: 1,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const rawDelimiter = typeof options.delimiter === 'string' ? options.delimiter : ',';
    const delimiter = rawDelimiter.replace(/\\t/g, '\t');
    if (!delimiter) {
      return { output: '', error: 'Delimiter cannot be empty.' };
    }

    const rawColumn = Number(options.column ?? 1);
    if (!Number.isFinite(rawColumn) || rawColumn < 1) {
      return { output: '', error: 'Column number must be 1 or greater.' };
    }

    const colIndex = Math.floor(rawColumn) - 1;
    const lines = input.split(/\r?\n/);
    const extracted = lines.map((line) => {
      const parts = line.split(delimiter);
      return parts[colIndex] ?? '';
    });

    return {
      output: extracted.join('\n'),
      info: `Extracted column ${colIndex + 1} from ${lines.length} row${lines.length === 1 ? '' : 's'}`,
    };
  },
};

export default columnExtractorTool;
