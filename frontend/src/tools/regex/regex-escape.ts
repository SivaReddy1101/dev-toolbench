import type { TextToolDefinition, ToolOptionValues } from '../types';

export function escapeForRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
}

const tool: TextToolDefinition = {
  id: 'regex-escape',
  name: 'Regex Escaper',
  category: 'Regex',
  description: 'Escape special characters so text can be matched literally in a regular expression; can also build a pattern from a list (a|b|c).',
  keywords: ['Escape Text for Regex', 'regex escape', 'regex', 'escape', 'literal', 'quote', 'special characters', 'alternation', 'pattern'],
  kind: 'text',
  inputPlaceholder: 'price (USD): $9.99?',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'text',
      choices: [
        { value: 'text', label: 'Escape the whole text' },
        { value: 'list', label: 'Each line → (a|b|c)' },
      ],
    },
    { id: 'wholeWord', label: 'Wrap in \\b…\\b', type: 'boolean', defaultValue: false },
    { id: 'jsLiteral', label: 'As JS literal /…/g', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    let pattern: string;
    if (options.mode === 'list') {
      const items = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
      pattern = `(?:${items.map(escapeForRegex).join('|')})`;
    } else {
      pattern = escapeForRegex(input);
    }
    if (options.wholeWord) pattern = `\\b${pattern}\\b`;
    return { output: options.jsLiteral ? `/${pattern}/g` : pattern };
  },
};

export default tool;
