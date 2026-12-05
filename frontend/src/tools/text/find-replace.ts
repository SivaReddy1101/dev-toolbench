import type { TextToolDefinition, ToolOptionValues } from '../types';
import { unescapeSeparator } from '../../utils/list-format';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Parses "find => replace" rules, one per line. */
export function parseRules(text: string): { find: string; replace: string }[] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const i = l.indexOf('=>');
      if (i < 0) return { find: l, replace: '' };
      return { find: l.slice(0, i).trim(), replace: l.slice(i + 2).trim() };
    });
}

const tool: TextToolDefinition = {
  id: 'find-replace',
  name: 'Find & Replace',
  category: 'Text Editing',
  description:
    'Replace text using one or many rules at once ("old => new" per line), with plain text or regex, whole words and case options.',
  keywords: ['Find & Replace (Many at Once)', 'find & replace (bulk)', 'find', 'replace', 'search', 'substitute', 'bulk', 'regex', 'rename', 'sed'],
  kind: 'text',
  inputPlaceholder: 'Paste the text to change...',
  options: [
    {
      id: 'rules',
      label: 'Rules: find => replace (separate several with ;;)',
      type: 'text',
      defaultValue: 'foo => bar',
      placeholder: 'colour => color ;; centre => center',
    },
    { id: 'regex', label: 'Regular expression', type: 'boolean', defaultValue: false },
    { id: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: true },
    { id: 'wholeWord', label: 'Whole words only', type: 'boolean', defaultValue: false },
    { id: 'escapes', label: 'Understand \\n and \\t', type: 'boolean', defaultValue: true },
  ],
  reference: [
    {
      title: 'Rules',
      columns: ['Rule', 'Effect'],
      rows: [
        ['old => new', 'Replace every "old" with "new"'],
        ['a => b ;; c => d', 'Several rules, applied left to right'],
        ['remove-me', 'No "=>": the text is deleted'],
        ['(\\w+)@(\\w+) => $2 at $1', 'Regex mode: $1, $2 insert captured groups'],
        ['\\n => , ', 'With escapes on: join lines with commas'],
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const rules = parseRules(String(options.rules ?? '').split(';;').join('\n'));
    if (!rules.length) return { output: input, info: 'Add a rule like  old => new' };
    const flags = 'g' + (options.caseSensitive === false ? 'i' : '');
    let text = input;
    let total = 0;
    for (const rule of rules) {
      let find = rule.find;
      let replace = rule.replace;
      if (options.escapes !== false) {
        replace = unescapeSeparator(replace);
        if (!options.regex) find = unescapeSeparator(find);
      }
      if (!find) continue;
      let pattern = options.regex ? find : escapeRegex(find);
      if (options.wholeWord) pattern = `\\b(?:${pattern})\\b`;
      let re: RegExp;
      try {
        re = new RegExp(pattern, flags);
      } catch (e) {
        return { output: '', error: `Rule "${rule.find}": ${(e as Error).message}` };
      }
      text = text.replace(re, (...args) => {
        total++;
        if (!options.regex) return replace;
        const groups = args.slice(1, -2) as string[];
        return replace.replace(/\$(\d)/g, (_, d) => groups[Number(d) - 1] ?? '');
      });
    }
    return { output: text, info: `${total} replacement${total === 1 ? '' : 's'} with ${rules.length} rule${rules.length === 1 ? '' : 's'}` };
  },
};

export default tool;
