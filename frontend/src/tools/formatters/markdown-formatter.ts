import { makePrettierTool } from '../../utils/prettier-tool';

export default makePrettierTool({
  id: 'markdown-formatter',
  name: 'Markdown Formatter',
  description: 'Tidy Markdown: consistent headings, list markers, numbering, spacing, aligned tables and wrapped code blocks, using Prettier.',
  keywords: ['Markdown Pretty Print / Tidy (Prettier)', 'markdown formatter', 'md beautifier', 'format markdown', 'markdown table align', 'prettier markdown', 'readme formatter'],
  langs: [{ value: 'markdown', label: 'Markdown' }],
  placeholder: '#Title\n* one\n+ two\n\n|a|b|\n|-|-|\n|long value|x|',
  examples: [{ label: 'Messy README', input: 'Project\n===\nSome *intro* text.\n* one\n+ two\n- three\n\n|Name|Value|\n|-|-|\n|alpha|1|\n|a much longer name|22|\n\n1. first\n1. second\n```js\nconst a=1\n```' }],
});
