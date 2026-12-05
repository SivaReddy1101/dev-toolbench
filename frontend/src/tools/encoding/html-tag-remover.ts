import type { TextToolDefinition, ToolOptionValues } from '../types';

const BASIC_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeBasicEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g,
    (match, entity: string) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const cp = parseInt(entity.slice(2), 16);
        return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : match;
      }
      if (entity.startsWith('#')) {
        const cp = parseInt(entity.slice(1), 10);
        return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : match;
      }
      return BASIC_ENTITIES[entity.toLowerCase()] ?? match;
    },
  );
}

function stripHtmlTags(input: string): string {
  const withoutScripts = input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  const withBreaks = withoutScripts
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, '\n');

  const stripped = withBreaks.replace(/<[^>]+>/g, '');
  const decoded = decodeBasicEntities(stripped);

  return decoded
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const htmlTagRemoverTool: TextToolDefinition = {
  id: 'html-tag-remover',
  name: 'HTML Tag Remover',
  category: 'Encoding & Decoding',
  description: 'Strip HTML tags and decode basic HTML entities to plain text.',
  keywords: ['Strip HTML Tags (Plain Text)', 'html tag remover', 'html', 'strip', 'tags', 'plain text', 'sanitize', 'extract'],
  kind: 'text',
  allowSwap: false,
  inputPlaceholder: 'Paste HTML markup to extract plain text...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const output = stripHtmlTags(input);
    return { output, info: `${output.length} chars` };
  },
};

export default htmlTagRemoverTool;
