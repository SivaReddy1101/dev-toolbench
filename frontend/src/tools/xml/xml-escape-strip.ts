import type { TextToolDefinition, ToolOptionValues } from '../types';

type XmlEscapeMode = 'escape' | 'unescape' | 'strip-comments';

function escapeXml(input: string, escapeQuotes: boolean): string {
  let out = input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  if (escapeQuotes) {
    out = out.replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  return out;
}

function unescapeXml(input: string): string {
  return input.replace(
    /&(amp|lt|gt|quot|apos|#(\d+)|#x([0-9a-fA-F]+));/g,
    (full, name: string, dec?: string, hex?: string) => {
      switch (name) {
        case 'amp':
          return '&';
        case 'lt':
          return '<';
        case 'gt':
          return '>';
        case 'quot':
          return '"';
        case 'apos':
          return "'";
        default: {
          const codePoint = dec
            ? Number.parseInt(dec, 10)
            : hex
              ? Number.parseInt(hex, 16)
              : Number.NaN;
          if (!Number.isNaN(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff) {
            return String.fromCodePoint(codePoint);
          }
          return full;
        }
      }
    },
  );
}

function stripXmlComments(input: string): { output: string; removedCount: number } {
  let removedCount = 0;
  const stripped = input.replace(/<!--[\s\S]*?-->/g, () => {
    removedCount++;
    return '';
  });
  const cleaned = stripped
    .replace(/^[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { output: cleaned, removedCount };
}

const xmlEscapeStripTool: TextToolDefinition = {
  id: 'xml-escape-strip',
  name: 'XML Escape & Comment Remover',
  category: 'XML Tools',
  description: 'Escape or unescape XML entities, or strip <!-- comments --> from XML.',
  keywords: ['XML Escape / Remove Comments', 'xml escape / strip comments', 'xml', 'escape', 'unescape', 'entities', 'strip', 'comments', 'sanitize'],
  kind: 'text',
  inputLabel: 'Input Text / XML',
  outputLabel: 'Output',
  inputPlaceholder: '<note><!-- secret -->5 < 10 & "ok"</note>',
  outputPlaceholder: 'Escaped, unescaped, or comment-stripped output will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'escape',
      choices: [
        { value: 'escape', label: 'Escape XML Entities' },
        { value: 'unescape', label: 'Unescape XML Entities' },
        { value: 'strip-comments', label: 'Strip <!-- Comments -->' },
      ],
    },
    {
      id: 'escapeQuotes',
      label: 'Escape quotes (" and \')',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const mode: XmlEscapeMode =
      options.mode === 'unescape' || options.mode === 'strip-comments'
        ? options.mode
        : 'escape';
    const escapeQuotes = options.escapeQuotes !== false;

    try {
      if (mode === 'escape') {
        const output = escapeXml(input, escapeQuotes);
        return { output, info: `Escaped XML entities (${output.length} chars)` };
      }

      if (mode === 'unescape') {
        const output = unescapeXml(input);
        return { output, info: `Unescaped XML entities (${output.length} chars)` };
      }

      const { output, removedCount } = stripXmlComments(input);
      return {
        output,
        info: `Removed ${removedCount} comment${removedCount === 1 ? '' : 's'}`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected error.';
      return { output: '', error: `XML processing failed: ${detail}` };
    }
  },
};

export default xmlEscapeStripTool;
