import type { TextToolDefinition, ToolOptionValues } from '../types';

const textCleanerTool: TextToolDefinition = {
  id: 'text-cleaner',
  name: 'Text Cleaner',
  category: 'Text Editing',
  description:
    'Clean up text by trimming lines, collapsing multiple spaces, removing empty lines, and removing extra line breaks.',
  keywords: ['Clean Up Text (Spaces, Blank Lines)', 'text cleaner', 'clean', 'trim', 'whitespace', 'spaces', 'empty lines', 'normalize'],
  kind: 'text',
  inputPlaceholder: 'Paste messy text here...',
  outputPlaceholder: 'Cleaned text will appear here...',
  options: [
    {
      id: 'trimLines',
      label: 'Trim lines',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'collapseSpaces',
      label: 'Collapse multiple spaces',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'removeEmptyLines',
      label: 'Remove all empty lines',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'removeExtraBreaks',
      label: 'Collapse extra line breaks',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const trimLines = options.trimLines !== false;
    const collapseSpaces = options.collapseSpaces !== false;
    const removeEmptyLines = Boolean(options.removeEmptyLines);
    const removeExtraBreaks = options.removeExtraBreaks !== false;

    let lines = input.replace(/\r\n?/g, '\n').split('\n');

    if (trimLines || collapseSpaces) {
      lines = lines.map((line) => {
        let next = line;
        if (collapseSpaces) {
          next = next.replace(/[ \t]+/g, ' ');
        }
        if (trimLines) {
          next = next.trim();
        }
        return next;
      });
    }

    if (removeEmptyLines) {
      lines = lines.filter((line) => line.length > 0);
    }

    let output = lines.join('\n');
    if (removeExtraBreaks && !removeEmptyLines) {
      output = output.replace(/\n{3,}/g, '\n\n');
    }

    return { output };
  },
};

export default textCleanerTool;
