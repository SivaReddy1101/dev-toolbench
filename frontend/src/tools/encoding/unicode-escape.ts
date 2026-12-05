import type { TextToolDefinition, ToolOptionValues } from '../types';

function escapeUnicode(input: string, asciiOnly: boolean): string {
  let out = '';
  for (const ch of input) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (asciiOnly && cp >= 0x20 && cp <= 0x7e) {
      out += ch;
    } else if (cp <= 0xffff) {
      out += `\\u${cp.toString(16).padStart(4, '0')}`;
    } else {
      out += `\\u{${cp.toString(16)}}`;
    }
  }
  return out;
}

function unescapeUnicode(input: string): string {
  return input.replace(
    /\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g,
    (_match, braced: string | undefined, fourHex: string | undefined) => {
      const hex = braced ?? fourHex ?? '';
      const cp = parseInt(hex, 16);
      if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff) {
        throw new Error(`Invalid Unicode code point: ${hex}`);
      }
      return String.fromCodePoint(cp);
    },
  );
}

const unicodeEscapeTool: TextToolDefinition = {
  id: 'unicode-escape',
  name: 'Unicode Escape & Unescape',
  category: 'Encoding & Decoding',
  description: 'Escape text to \\uXXXX / \\u{XXXXX} sequences or unescape back to text.',
  keywords: ['Unicode Escapes ↔ Text (\\u00e9)', 'unicode escape / unescape', 'unicode', 'escape', 'unescape', 'codepoint', 'utf16'],
  kind: 'text',
  inputPlaceholder: 'Enter text or \\uXXXX / \\u{XXXXX} escapes...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'escape',
      choices: [
        { value: 'escape', label: 'Escape' },
        { value: 'unescape', label: 'Unescape' },
      ],
    },
    {
      id: 'asciiOnly',
      label: 'Keep Printable ASCII',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'unescape' ? 'unescape' : 'escape';
    const asciiOnly = options.asciiOnly !== false;

    if (direction === 'escape') {
      const output = escapeUnicode(input, asciiOnly);
      return { output, info: `${output.length} chars` };
    }

    try {
      const output = unescapeUnicode(input);
      return { output, info: `${output.length} chars` };
    } catch {
      return {
        output: '',
        error: 'Input contains an out-of-range Unicode escape sequence.',
      };
    }
  },
};

export default unicodeEscapeTool;
