import type { TextToolDefinition, ToolOptionValues } from '../types';

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const RAW_TEXT_TAGS = new Set(['script', 'style', 'pre', 'textarea']);

interface HtmlToken {
  type: 'tag' | 'comment' | 'doctype' | 'text';
  value: string;
}

function tokenizeHtml(html: string): HtmlToken[] {
  const tokens: HtmlToken[] = [];
  let i = 0;
  const len = html.length;

  while (i < len) {
    if (html[i] === '<') {
      if (html.startsWith('<!--', i)) {
        const end = html.indexOf('-->', i + 4);
        const closeIdx = end === -1 ? len : end + 3;
        tokens.push({ type: 'comment', value: html.slice(i, closeIdx) });
        i = closeIdx;
        continue;
      }

      if (html.slice(i, i + 9).toLowerCase() === '<!doctype') {
        const end = html.indexOf('>', i + 2);
        const closeIdx = end === -1 ? len : end + 1;
        tokens.push({ type: 'doctype', value: html.slice(i, closeIdx) });
        i = closeIdx;
        continue;
      }

      const tagEnd = findTagEnd(html, i + 1);
      const tagStr = html.slice(i, tagEnd);
      tokens.push({ type: 'tag', value: tagStr });
      i = tagEnd;

      const openMatch = /^<([a-zA-Z0-9-]+)(?:[\s/>]|$)/.exec(tagStr);
      if (openMatch && !tagStr.endsWith('/>')) {
        const tagName = openMatch[1].toLowerCase();
        if (RAW_TEXT_TAGS.has(tagName)) {
          const closeRe = new RegExp(`</${tagName}\\s*>`, 'i');
          const rest = html.slice(i);
          const closeMatch = closeRe.exec(rest);
          if (closeMatch) {
            if (closeMatch.index > 0) {
              tokens.push({
                type: 'text',
                value: rest.slice(0, closeMatch.index),
              });
            }
            tokens.push({
              type: 'tag',
              value: rest.slice(closeMatch.index, closeMatch.index + closeMatch[0].length),
            });
            i += closeMatch.index + closeMatch[0].length;
          }
        }
      }
    } else {
      const nextTag = html.indexOf('<', i);
      const end = nextTag === -1 ? len : nextTag;
      tokens.push({ type: 'text', value: html.slice(i, end) });
      i = end;
    }
  }

  return tokens;
}

function findTagEnd(html: string, start: number): number {
  let quote: string | null = null;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i + 1;
    }
  }
  return html.length;
}

function getTagName(tag: string): string {
  const match = /^<\/?\s*([a-zA-Z0-9-]+)/.exec(tag);
  return match ? match[1].toLowerCase() : '';
}

function formatHtml(html: string, indentUnit: string): string {
  const tokens = tokenizeHtml(html);
  const lines: string[] = [];
  let depth = 0;
  let insideRawTag = false;

  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx];

    if (token.type === 'doctype' || token.type === 'comment') {
      lines.push(`${indentUnit.repeat(depth)}${token.value.trim()}`);
      continue;
    }

    if (token.type === 'text') {
      if (insideRawTag) {
        const trimmedRaw = token.value.replace(/^\n+|\n+$/g, '');
        if (trimmedRaw) {
          lines.push(trimmedRaw);
        }
        continue;
      }
      const collapsed = token.value.replace(/\s+/g, ' ').trim();
      if (collapsed) {
        lines.push(`${indentUnit.repeat(depth)}${collapsed}`);
      }
      continue;
    }

    const tagStr = token.value.trim();
    const isClosing = tagStr.startsWith('</');
    const tagName = getTagName(tagStr);
    const isVoid = VOID_TAGS.has(tagName) || tagStr.endsWith('/>');

    if (isClosing) {
      depth = Math.max(0, depth - 1);
      if (RAW_TEXT_TAGS.has(tagName)) {
        insideRawTag = false;
      }
      lines.push(`${indentUnit.repeat(depth)}${tagStr}`);
    } else {
      lines.push(`${indentUnit.repeat(depth)}${tagStr}`);
      if (!isVoid) {
        depth++;
        if (RAW_TEXT_TAGS.has(tagName)) {
          insideRawTag = true;
        }
      }
    }
  }

  return lines.join('\n');
}

function minifyHtml(html: string): string {
  const tokens = tokenizeHtml(html);
  const parts: string[] = [];
  let insideRawTag = false;

  for (const token of tokens) {
    if (token.type === 'comment') {
      continue;
    }
    if (token.type === 'doctype') {
      parts.push(token.value.replace(/\s+/g, ' ').trim());
      continue;
    }
    if (token.type === 'text') {
      if (insideRawTag) {
        parts.push(token.value);
      } else {
        const collapsed = token.value.replace(/\s+/g, ' ');
        if (collapsed.trim()) {
          parts.push(collapsed.trim());
        }
      }
      continue;
    }

    const tagStr = token.value.replace(/\s+/g, ' ').trim();
    const tagName = getTagName(tagStr);
    const isClosing = tagStr.startsWith('</');
    const isVoid = VOID_TAGS.has(tagName) || tagStr.endsWith('/>');

    if (isClosing && RAW_TEXT_TAGS.has(tagName)) {
      insideRawTag = false;
    } else if (!isClosing && !isVoid && RAW_TEXT_TAGS.has(tagName)) {
      insideRawTag = true;
    }

    parts.push(tagStr);
  }

  return parts.join('');
}

const htmlFormatterTool: TextToolDefinition = {
  id: 'html-formatter',
  name: 'HTML Formatter & Minifier',
  category: 'Code Formatters',
  description: 'Format or minify HTML while preserving void tags like <br>, <img>, and <input>.',
  keywords: ['HTML Pretty Print / Beautify & Minify', 'html formatter', 'html', 'format', 'minify', 'pretty', 'beautify', 'tags'],
  kind: 'text',
  inputPlaceholder: 'Paste HTML here, e.g. <div><p>Hello</p><br><img src="a.png"></div>',
  outputPlaceholder: 'Formatted HTML will appear here...',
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
        mode === 'minify' ? minifyHtml(trimmed) : formatHtml(trimmed, indentUnit);

      return {
        output,
        info:
          mode === 'minify'
            ? `Minified HTML (${output.length} chars)`
            : `Formatted HTML (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to process HTML.';
      return {
        output: '',
        error: `Could not format HTML: ${detail}`,
      };
    }
  },
};

export default htmlFormatterTool;
