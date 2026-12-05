import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'line-filter',
  name: 'Line Filter',
  category: 'Text Editing',
  description: 'Keep or remove lines that contain, start with, end with or match a pattern — like grep and grep -v.',
  keywords: ['Keep or Remove Lines Containing…', 'line filter (grep)', 'grep', 'filter', 'lines', 'contains', 'match', 'exclude', 'include', 'log'],
  kind: 'text',
  inputPlaceholder: 'Paste lines or a log file...',
  options: [
    {
      id: 'action',
      label: 'Lines to',
      type: 'select',
      defaultValue: 'keep',
      choices: [
        { value: 'keep', label: 'Keep matching' },
        { value: 'remove', label: 'Remove matching' },
      ],
    },
    {
      id: 'match',
      label: 'Match when line',
      type: 'select',
      defaultValue: 'contains',
      choices: [
        { value: 'contains', label: 'Contains' },
        { value: 'starts', label: 'Starts with' },
        { value: 'ends', label: 'Ends with' },
        { value: 'equals', label: 'Equals' },
        { value: 'regex', label: 'Matches regex' },
        { value: 'empty', label: 'Is empty' },
      ],
    },
    { id: 'pattern', label: 'Text / pattern (| = or)', type: 'text', defaultValue: '', placeholder: 'ERROR|WARN' },
    { id: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: false },
    { id: 'lineNumbers', label: 'Show line numbers', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const match = String(options.match ?? 'contains');
    const raw = String(options.pattern ?? '');
    const cs = Boolean(options.caseSensitive);
    const norm = (s: string) => (cs ? s : s.toLowerCase());
    const terms = raw.split('|').filter((t) => t !== '').map(norm);
    let re: RegExp | null = null;
    if (match === 'regex' && raw) {
      try {
        re = new RegExp(raw, cs ? '' : 'i');
      } catch (e) {
        return { output: '', error: `Invalid regex: ${(e as Error).message}` };
      }
    }
    if (match !== 'empty' && !raw) return { output: input, info: 'Type text to filter by' };

    const test = (line: string): boolean => {
      const l = norm(line);
      switch (match) {
        case 'starts':
          return terms.some((t) => l.startsWith(t));
        case 'ends':
          return terms.some((t) => l.endsWith(t));
        case 'equals':
          return terms.some((t) => l.trim() === t.trim());
        case 'regex':
          return re!.test(line);
        case 'empty':
          return line.trim() === '';
        default:
          return terms.some((t) => l.includes(t));
      }
    };
    const keep = options.action !== 'remove';
    const lines = input.split(/\r?\n/);
    const out: string[] = [];
    lines.forEach((line, i) => {
      if (test(line) === keep) out.push(options.lineNumbers ? `${i + 1}: ${line}` : line);
    });
    return { output: out.join('\n'), info: `${out.length} of ${lines.length} lines` };
  },
};

export default tool;
