import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'editorconfig-generator',
  name: '.editorconfig Generator',
  category: 'Config File Generators',
  description: 'Create an .editorconfig so every editor uses the same indentation, line endings and charset, with sensible per-language overrides.',
  keywords: ['.editorconfig File Maker', '.editorconfig generator', 'editorconfig', 'indent', 'tabs', 'spaces', 'line endings', 'config', 'formatting'],
  kind: 'text',
  generatorMode: true,
  outputLabel: '.editorconfig',
  options: [
    {
      id: 'indentStyle',
      label: 'Indent with',
      type: 'select',
      defaultValue: 'space',
      choices: [
        { value: 'space', label: 'Spaces' },
        { value: 'tab', label: 'Tabs' },
      ],
    },
    { id: 'indentSize', label: 'Indent size', type: 'number', defaultValue: 2, min: 1, max: 8 },
    {
      id: 'eol',
      label: 'Line endings',
      type: 'select',
      defaultValue: 'lf',
      choices: [
        { value: 'lf', label: 'LF (Linux/macOS)' },
        { value: 'crlf', label: 'CRLF (Windows)' },
      ],
    },
    { id: 'maxLine', label: 'Max line length (0 = off)', type: 'number', defaultValue: 0, min: 0, max: 400 },
    { id: 'python', label: 'Python: 4 spaces', type: 'boolean', defaultValue: true },
    { id: 'makefile', label: 'Makefile: tabs', type: 'boolean', defaultValue: true },
    { id: 'markdown', label: 'Markdown: keep trailing spaces', type: 'boolean', defaultValue: true },
    { id: 'csharp', label: 'C#/Java: 4 spaces', type: 'boolean', defaultValue: false },
    { id: 'windowsScripts', label: '.bat/.ps1/.cmd: CRLF', type: 'boolean', defaultValue: true },
  ],
  run(_input: string, o: ToolOptionValues) {
    const lines = [
      '# EditorConfig: https://editorconfig.org',
      'root = true',
      '',
      '[*]',
      'charset = utf-8',
      `end_of_line = ${o.eol === 'crlf' ? 'crlf' : 'lf'}`,
      `indent_style = ${o.indentStyle === 'tab' ? 'tab' : 'space'}`,
      `indent_size = ${Number(o.indentSize) || 2}`,
      'insert_final_newline = true',
      'trim_trailing_whitespace = true',
    ];
    if (Number(o.maxLine) > 0) lines.push(`max_line_length = ${Number(o.maxLine)}`);
    if (o.python) lines.push('', '[*.py]', 'indent_style = space', 'indent_size = 4');
    if (o.csharp) lines.push('', '[*.{cs,java,kt}]', 'indent_style = space', 'indent_size = 4');
    if (o.makefile) lines.push('', '[{Makefile,*.mk}]', 'indent_style = tab');
    if (o.markdown) lines.push('', '[*.md]', 'trim_trailing_whitespace = false');
    if (o.windowsScripts) lines.push('', '[*.{bat,cmd,ps1}]', 'end_of_line = crlf');
    lines.push('', '[*.{json,yml,yaml}]', 'indent_style = space', 'indent_size = 2');
    return { output: lines.join('\n') };
  },
};

export default tool;
