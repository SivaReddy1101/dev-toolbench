import type { TextToolDefinition, ToolOptionValues } from '../types';
import { CODE_TO_ENTITY, ENTITY_TO_CODE } from '../../data/html-entity-names';

const ENCODE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

type Scope = 'special' | 'named' | 'decimal' | 'hex';

/** & < > " ' always; with a wider scope also every non-ASCII character (names where HTML has one). */
function encodeHtmlEntities(input: string, scope: Scope = 'special'): string {
  let out = '';
  for (const ch of input) {
    if (ENCODE_MAP[ch]) {
      out += ENCODE_MAP[ch];
      continue;
    }
    const cp = ch.codePointAt(0)!;
    if (scope === 'special' || cp < 128) {
      out += ch;
      continue;
    }
    const name = CODE_TO_ENTITY.get(cp);
    if (scope === 'named' && name) out += `&${name};`;
    else if (scope === 'hex') out += `&#x${cp.toString(16).toUpperCase()};`;
    else out += `&#${cp};`;
  }
  return out;
}

function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]{1,31});/g,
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
      const cp = ENTITY_TO_CODE[entity];
      return cp === undefined ? match : String.fromCodePoint(cp);
    },
  );
}

const htmlEntitiesTool: TextToolDefinition = {
  id: 'html-entities',
  name: 'HTML Entity Encoder & Decoder',
  category: 'Encoding & Decoding',
  description: 'Escape or unescape HTML entities (&, <, >, ", \', and numeric &#...; / &#x...;).',
  keywords: ['HTML Special Characters Encode / Decode (&amp;)', 'html entities encode / decode', 'html', 'entities', 'escape', 'unescape', 'amp', 'lt', 'gt'],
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
    {
      id: 'scope',
      label: 'Encode',
      type: 'select',
      defaultValue: 'special',
      choices: [
        { value: 'special', label: 'Only & < > " \' (safe for HTML)' },
        { value: 'named', label: 'Also accents & symbols, by name (&eacute; &euro;)' },
        { value: 'decimal', label: 'Also accents & symbols, as numbers (&#233;)' },
        { value: 'hex', label: 'Also accents & symbols, as hex (&#xE9;)' },
      ],
    },
  ],
  examples: [
    { label: 'HTML snippet', input: '<a href="x?a=1&b=2">Tom & Jerry</a>' },
    { label: 'Accents & symbols', input: 'Café – 5 € • © 2026', options: { direction: 'encode', scope: 'named' } },
    { label: 'Decode', input: 'Fish &amp; Chips &ndash; &pound;5 &bull; caf&eacute; &#x2713;', options: { direction: 'decode' } },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const output =
      direction === 'encode' ? encodeHtmlEntities(input, (options.scope as Scope) ?? 'special') : decodeHtmlEntities(input);
    return { output, info: `${output.length} chars` };
  },
};

export default htmlEntitiesTool;
