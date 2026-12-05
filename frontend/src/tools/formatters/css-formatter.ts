import type { TextToolDefinition, ToolOptionValues } from '../types';

function formatCss(css: string, indentUnit: string): string {
  const lines: string[] = [];
  let depth = 0;
  let current = '';
  let i = 0;
  const len = css.length;

  const flushLine = () => {
    const trimmed = current.replace(/\s+/g, ' ').trim();
    if (trimmed) {
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx !== -1 && depth > 0) {
        const prop = trimmed.slice(0, colonIdx).trim();
        const val = trimmed.slice(colonIdx + 1).trim();
        lines.push(`${indentUnit.repeat(depth)}${prop}: ${val};`);
      } else {
        lines.push(`${indentUnit.repeat(depth)}${trimmed}`);
      }
    }
    current = '';
  };

  while (i < len) {
    const ch = css[i];
    const next = css[i + 1];

    if (ch === '/' && next === '*') {
      flushLine();
      const end = css.indexOf('*/', i + 2);
      const comment = end === -1 ? css.slice(i) : css.slice(i, end + 2);
      lines.push(`${indentUnit.repeat(depth)}${comment.trim()}`);
      i = end === -1 ? len : end + 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      let str = ch;
      i++;
      while (i < len) {
        const c = css[i];
        str += c;
        if (c === '\\' && i + 1 < len) {
          i++;
          str += css[i];
        } else if (c === quote) {
          i++;
          break;
        }
        i++;
      }
      current += str;
      continue;
    }

    if (ch === '{') {
      const selector = current.replace(/\s+/g, ' ').trim();
      lines.push(`${indentUnit.repeat(depth)}${selector ? `${selector} ` : ''}{`);
      current = '';
      depth++;
      i++;
      continue;
    }

    if (ch === '}') {
      flushLine();
      depth = Math.max(0, depth - 1);
      lines.push(`${indentUnit.repeat(depth)}}`);
      i++;
      continue;
    }

    if (ch === ';') {
      const decl = current.replace(/\s+/g, ' ').trim();
      if (decl) {
        const colonIdx = decl.indexOf(':');
        if (colonIdx !== -1 && depth > 0) {
          const prop = decl.slice(0, colonIdx).trim();
          const val = decl.slice(colonIdx + 1).trim();
          lines.push(`${indentUnit.repeat(depth)}${prop}: ${val};`);
        } else {
          lines.push(`${indentUnit.repeat(depth)}${decl};`);
        }
      }
      current = '';
      i++;
      continue;
    }

    current += ch;
    i++;
  }

  flushLine();
  return lines.join('\n');
}

function minifyCss(css: string): string {
  let out = '';
  let i = 0;
  const len = css.length;
  let pendingSpace = false;

  while (i < len) {
    const ch = css[i];
    const next = css[i + 1];

    if (ch === '/' && next === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      if (pendingSpace && out.length > 0 && !/[{:;,>+~(\s]/.test(out[out.length - 1])) {
        out += ' ';
      }
      pendingSpace = false;
      const quote = ch;
      out += ch;
      i++;
      while (i < len) {
        const c = css[i];
        out += c;
        if (c === '\\' && i + 1 < len) {
          i++;
          out += css[i];
        } else if (c === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (/\s/.test(ch)) {
      pendingSpace = true;
      i++;
      continue;
    }

    if ('{}:;,'.includes(ch)) {
      if (ch === '}' && out.endsWith(';')) {
        out = out.slice(0, -1);
      }
      pendingSpace = false;
      out += ch;
      i++;
      continue;
    }

    if (
      pendingSpace &&
      out.length > 0 &&
      !'{}:;,('.includes(out[out.length - 1])
    ) {
      out += ' ';
    }
    pendingSpace = false;
    out += ch;
    i++;
  }

  return out.trim();
}

const cssFormatterTool: TextToolDefinition = {
  id: 'css-formatter',
  name: 'CSS Formatter & Minifier',
  category: 'Code Formatters',
  description: 'Format or minify CSS stylesheets.',
  keywords: ['CSS Pretty Print / Beautify & Minify', 'css formatter', 'css', 'format', 'minify', 'stylesheet', 'beautify', 'pretty'],
  kind: 'text',
  inputPlaceholder: 'Paste CSS here, e.g. body{margin:0;color:#333}',
  outputPlaceholder: 'Formatted CSS will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'format',
      choices: [
        { value: 'format', label: 'Format (pretty)' },
        { value: 'minify', label: 'Minify' },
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
      const mode = options.mode === 'minify' ? 'minify' : 'format';
      const indentUnit = options.indent === '4' ? '    ' : '  ';
      const output =
        mode === 'minify' ? minifyCss(trimmed) : formatCss(trimmed, indentUnit);

      return {
        output,
        info:
          mode === 'minify'
            ? `Minified CSS (${output.length} chars)`
            : `Formatted CSS (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to process CSS.';
      return {
        output: '',
        error: `Could not format CSS: ${detail}`,
      };
    }
  },
};

export default cssFormatterTool;
