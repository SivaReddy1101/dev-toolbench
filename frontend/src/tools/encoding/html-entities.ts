import type { TextToolDefinition, ToolOptionValues } from '../types';

const ENCODE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const NAMED_DECODE_MAP: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
};

function encodeHtmlEntities(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => ENCODE_MAP[ch] ?? ch);
}

function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (match, entity: string) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const codePoint = parseInt(entity.slice(2), 16);
        if (Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff) {
          return String.fromCodePoint(codePoint);
        }
        return match;
      }
      if (entity.startsWith('#')) {
        const codePoint = parseInt(entity.slice(1), 10);
        if (Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff) {
          return String.fromCodePoint(codePoint);
        }
        return match;
      }
      return NAMED_DECODE_MAP[entity.toLowerCase()] ?? match;
    },
  );
}

const htmlEntitiesTool: TextToolDefinition = {
  id: 'html-entities',
  name: 'HTML Special Characters Encode / Decode (&amp;)',
  category: 'Encoding & Decoding',
  description: 'Escape or unescape HTML entities (&, <, >, ", \', and numeric &#...; / &#x...;).',
  keywords: ['html entities encode / decode', 'html', 'entities', 'escape', 'unescape', 'amp', 'lt', 'gt'],
  kind: 'text',
  inputPlaceholder: 'Enter HTML or text with entities...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'encode',
      choices: [
        { value: 'encode', label: 'Encode' },
        { value: 'decode', label: 'Decode' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const output =
      direction === 'encode' ? encodeHtmlEntities(input) : decodeHtmlEntities(input);
    return { output, info: `${output.length} chars` };
  },
};

export default htmlEntitiesTool;
