import type { TextToolDefinition, ToolOptionValues } from '../types';

type EscapeLang = 'js' | 'csharp' | 'python' | 'regex';

function escapeString(input: string, lang: EscapeLang): string {
  if (lang === 'regex') {
    return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  let out = input
    .replace(/\\/g, '\\\\')
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/\x08/g, '\\b')
    .replace(/\f/g, '\\f')
    .replace(/"/g, '\\"');

  if (lang === 'js' || lang === 'python') {
    out = out.replace(/'/g, "\\'");
  }

  return out;
}

function unescapeString(input: string, lang: EscapeLang): string {
  if (lang === 'regex') {
    return input.replace(/\\([.*+?^${}()|[\]\\])/g, '$1');
  }

  return input.replace(
    /\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\\'"nrtbf0])/g,
    (_match, seq: string) => {
      switch (seq) {
        case '\\':
          return '\\';
        case "'":
          return "'";
        case '"':
          return '"';
        case 'n':
          return '\n';
        case 'r':
          return '\r';
        case 't':
          return '\t';
        case 'b':
          return '\b';
        case 'f':
          return '\f';
        case '0':
          return '\0';
        default:
          if (seq.startsWith('u') || seq.startsWith('x')) {
            return String.fromCharCode(parseInt(seq.slice(1), 16));
          }
          return seq;
      }
    },
  );
}

const stringEscapeTool: TextToolDefinition = {
  id: 'string-escape',
  name: 'String Escaper for Code',
  category: 'Code Generation',
  description: 'Escape or unescape strings for JS/TS, C#, Python, or Regular Expressions.',
  keywords: ['Escape Text for Code (JS, C#, SQL…)', 'string escape / unescape', 'escape', 'unescape', 'string', 'javascript', 'csharp', 'python', 'regex'],
  kind: 'text',
  inputPlaceholder: 'Enter text to escape or unescape...',
  outputPlaceholder: 'Result will appear here...',
  options: [
    {
      id: 'action',
      label: 'Action',
      type: 'select',
      defaultValue: 'escape',
      choices: [
        { value: 'escape', label: 'Escape' },
        { value: 'unescape', label: 'Unescape' },
      ],
    },
    {
      id: 'language',
      label: 'Language / Format',
      type: 'select',
      defaultValue: 'js',
      choices: [
        { value: 'js', label: 'JavaScript / TypeScript' },
        { value: 'csharp', label: 'C#' },
        { value: 'python', label: 'Python' },
        { value: 'regex', label: 'Regular Expression' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    try {
      const action = options.action === 'unescape' ? 'unescape' : 'escape';
      const language = (options.language as EscapeLang) || 'js';
      const output =
        action === 'escape'
          ? escapeString(input, language)
          : unescapeString(input, language);
      return { output };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return { output: '', error: `Could not process string: ${detail}` };
    }
  },
};

export default stringEscapeTool;
