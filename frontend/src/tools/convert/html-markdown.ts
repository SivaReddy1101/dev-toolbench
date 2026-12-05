import { marked } from 'marked';
import TurndownService from 'turndown';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const htmlMarkdownTool: TextToolDefinition = {
  id: 'html-markdown',
  name: 'HTML to Markdown Converter',
  category: 'HTML, Markdown & Tables',
  description: 'Convert between HTML and Markdown using Turndown and Marked.',
  keywords: ['HTML ↔ Markdown', 'html', 'markdown', 'md', 'turndown', 'marked', 'convert'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'html-to-md',
      choices: [
        { value: 'html-to-md', label: 'HTML → Markdown' },
        { value: 'md-to-html', label: 'Markdown → HTML' },
      ],
    },
    {
      id: 'headingStyle', showWhen: { option: 'mode', is: ['html-to-md'] },
      label: 'Heading style',
      type: 'select',
      defaultValue: 'atx',
      choices: [
        { value: 'atx', label: 'ATX (# Heading)' },
        { value: 'setext', label: 'Setext (Underlined)' },
      ],
    },
    {
      id: 'bulletListMarker', showWhen: { option: 'mode', is: ['html-to-md'] },
      label: 'Bullet marker',
      type: 'select',
      defaultValue: '-',
      choices: [
        { value: '-', label: 'Dash (-)' },
        { value: '*', label: 'Asterisk (*)' },
        { value: '+', label: 'Plus (+)' },
      ],
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: '<h1>Hello</h1><p>World with <strong>bold</strong> text.</p>',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter HTML or Markdown input.' };
    }

    const mode = String(options.mode ?? 'html-to-md');
    const headingStyle =
      options.headingStyle === 'setext' ? 'setext' : 'atx';
    const bulletListMarker =
      options.bulletListMarker === '*'
        ? '*'
        : options.bulletListMarker === '+'
          ? '+'
          : '-';

    try {
      if (mode === 'html-to-md') {
        const turndown = new TurndownService({
          headingStyle,
          bulletListMarker,
          codeBlockStyle: 'fenced',
        });
        return { output: turndown.turndown(trimmed).trimEnd() };
      } else {
        const html = marked.parse(trimmed, { async: false });
        return { output: html.trimEnd() };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between HTML and Markdown.',
      };
    }
  },
};

export default htmlMarkdownTool;
