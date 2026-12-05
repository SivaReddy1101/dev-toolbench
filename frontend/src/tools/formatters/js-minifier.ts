import type { TextToolDefinition, ToolOptionValues } from '../types';

function isIdentChar(ch: string): boolean {
  return /[a-zA-Z0-9_$]/.test(ch);
}

function canPrecedeRegex(prevToken: string): boolean {
  if (!prevToken) {
    return true;
  }
  const regexPrefixes = new Set([
    '(',
    '[',
    '{',
    ',',
    ';',
    ':',
    '=',
    '!',
    '?',
    '&',
    '|',
    '^',
    '~',
    '+',
    '-',
    '*',
    '/',
    '%',
    '<',
    '>',
    'return',
    'typeof',
    'void',
    'delete',
    'throw',
    'in',
    'of',
    'instanceof',
    'new',
    'case',
    'else',
    'do',
    'await',
    'yield',
  ]);
  return regexPrefixes.has(prevToken);
}

interface JsToken {
  type: 'string' | 'regex' | 'comment' | 'word' | 'punct' | 'whitespace';
  value: string;
}

function tokenizeJs(code: string): JsToken[] {
  const tokens: JsToken[] = [];
  let i = 0;
  const len = code.length;
  let lastNonWs = '';

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < len && /\s/.test(code[j])) {
        j++;
      }
      tokens.push({ type: 'whitespace', value: code.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === '/' && next === '/') {
      const nl = code.indexOf('\n', i + 2);
      const end = nl === -1 ? len : nl;
      tokens.push({ type: 'comment', value: code.slice(i, end) });
      i = end;
      continue;
    }

    if (ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      const closeIdx = end === -1 ? len : end + 2;
      tokens.push({ type: 'comment', value: code.slice(i, closeIdx) });
      i = closeIdx;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (code[j] === '\\') {
          j += 2;
          continue;
        }
        if (code[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      const val = code.slice(i, j);
      tokens.push({ type: 'string', value: val });
      lastNonWs = val;
      i = j;
      continue;
    }

    if (ch === '/' && canPrecedeRegex(lastNonWs)) {
      let j = i + 1;
      let inClass = false;
      while (j < len) {
        const c = code[j];
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '[') {
          inClass = true;
        } else if (c === ']' && inClass) {
          inClass = false;
        } else if (c === '/' && !inClass) {
          j++;
          while (j < len && /[a-zA-Z]/.test(code[j])) {
            j++;
          }
          break;
        } else if (c === '\n') {
          break;
        }
        j++;
      }
      const val = code.slice(i, j);
      tokens.push({ type: 'regex', value: val });
      lastNonWs = val;
      i = j;
      continue;
    }

    if (isIdentChar(ch)) {
      let j = i + 1;
      while (j < len && isIdentChar(code[j])) {
        j++;
      }
      const val = code.slice(i, j);
      tokens.push({ type: 'word', value: val });
      lastNonWs = val;
      i = j;
      continue;
    }

    tokens.push({ type: 'punct', value: ch });
    lastNonWs = ch;
    i++;
  }

  return tokens;
}

function minifyJs(code: string): string {
  const tokens = tokenizeJs(code);
  let out = '';
  let lastToken: JsToken | null = null;
  let hadNewline = false;

  for (const token of tokens) {
    if (token.type === 'comment') {
      continue;
    }
    if (token.type === 'whitespace') {
      if (token.value.includes('\n')) {
        hadNewline = true;
      }
      continue;
    }

    if (lastToken) {
      const prevChar = out[out.length - 1] ?? '';
      const nextChar = token.value[0] ?? '';
      const needsSpace =
        (isIdentChar(prevChar) && isIdentChar(nextChar)) ||
        (prevChar === '+' && nextChar === '+') ||
        (prevChar === '-' && nextChar === '-') ||
        (prevChar === '/' && nextChar === '/') ||
        (hadNewline &&
          isIdentChar(prevChar) &&
          (token.type === 'string' || token.type === 'regex'));

      if (needsSpace) {
        out += ' ';
      }
    }

    out += token.value;
    lastToken = token;
    hadNewline = false;
  }

  return out.trim();
}

function formatJs(code: string, indentUnit: string): string {
  const tokens = tokenizeJs(code);
  const lines: string[] = [];
  let line = '';
  let depth = 0;

  const pushLine = () => {
    const trimmed = line.trim();
    if (trimmed) {
      lines.push(`${indentUnit.repeat(depth)}${trimmed}`);
    }
    line = '';
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'whitespace') {
      if (line && !line.endsWith(' ')) {
        line += ' ';
      }
      continue;
    }

    if (token.type === 'comment') {
      if (token.value.startsWith('//')) {
        pushLine();
        lines.push(`${indentUnit.repeat(depth)}${token.value}`);
      } else {
        pushLine();
        lines.push(`${indentUnit.repeat(depth)}${token.value}`);
      }
      continue;
    }

    if (token.type === 'punct' && token.value === '{') {
      line = line.trimEnd();
      if (line) {
        line += ' {';
      } else {
        line = '{';
      }
      pushLine();
      depth++;
      continue;
    }

    if (token.type === 'punct' && token.value === '}') {
      pushLine();
      depth = Math.max(0, depth - 1);
      line = '}';
      const nextNonWs = tokens.slice(i + 1).find((t) => t.type !== 'whitespace');
      if (!nextNonWs || (nextNonWs.value !== ';' && nextNonWs.value !== ',' && nextNonWs.value !== ')')) {
        pushLine();
      }
      continue;
    }

    if (token.type === 'punct' && token.value === ';') {
      line = `${line.trimEnd()};`;
      pushLine();
      continue;
    }

    if (token.type === 'punct' && (token.value === ',' || token.value === ':')) {
      line = `${line.trimEnd()}${token.value} `;
      continue;
    }

    if (token.type === 'punct' && (token.value === '(' || token.value === '[')) {
      line += token.value;
      continue;
    }

    if (token.type === 'punct' && (token.value === ')' || token.value === ']')) {
      line = `${line.trimEnd()}${token.value}`;
      continue;
    }

    line += token.value;
  }

  pushLine();
  return lines.join('\n');
}

const jsMinifierTool: TextToolDefinition = {
  id: 'js-minifier',
  name: 'JavaScript Formatter & Minifier',
  category: 'Code Formatters',
  description: 'Minify or format JavaScript and JSON-like code while preserving strings and regexes.',
  keywords: ['JavaScript Pretty Print / Beautify & Minify', 'js minifier & formatter', 'js', 'javascript', 'pretty', 'beautify', 'minify', 'format', 'strip', 'comments', 'whitespace'],
  kind: 'text',
  inputPlaceholder: 'Paste JavaScript code here...',
  outputPlaceholder: 'Minified or formatted JavaScript will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'minify',
      choices: [
        { value: 'minify', label: 'Minify' },
        { value: 'format', label: 'Format (pretty)' },
      ],
    },
    {
      id: 'indent',
      label: 'Indent',
      type: 'select',
      defaultValue: '2',
      choices: [
        { value: '2', label: '2 spaces' },
        { value: '4', label: '4 spaces' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const mode = options.mode === 'format' ? 'format' : 'minify';
      const indentUnit = options.indent === '4' ? '    ' : '  ';
      const output =
        mode === 'format' ? formatJs(trimmed, indentUnit) : minifyJs(trimmed);

      return {
        output,
        info:
          mode === 'minify'
            ? `Minified (${output.length} chars)`
            : `Formatted (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to process JavaScript.';
      return {
        output: '',
        error: `Could not process JavaScript: ${detail}`,
      };
    }
  },
};

export default jsMinifierTool;
