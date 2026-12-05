import type { TextToolDefinition, ToolOptionValues } from '../types';

function toUrlSlug(input: string, separator: '-' | '_', lowercase: boolean): string {
  const stripped = input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cased = lowercase ? stripped.toLowerCase() : stripped;
  const escapedSep = separator === '-' ? '\\-' : '_';

  return cased
    .replace(/[^a-zA-Z0-9]+/g, separator)
    .replace(new RegExp(`^${escapedSep}+|${escapedSep}+$`, 'g'), '');
}

const urlSlugTool: TextToolDefinition = {
  id: 'url-slug',
  name: 'URL Slug Generator',
  category: 'Encoding & Decoding',
  description: 'Convert titles or text into clean URL slugs with accent stripping.',
  keywords: ['Title → URL Slug', 'url slug generator', 'slug', 'url', 'permalink', 'kebab', 'snake', 'normalize'],
  kind: 'text',
  inputMode: 'line',
  allowSwap: false,
  inputPlaceholder: 'Enter title or phrase (e.g. Café & Crème Brûlée!)...',
  options: [
    {
      id: 'separator',
      label: 'Separator',
      type: 'select',
      defaultValue: '-',
      choices: [
        { value: '-', label: 'Hyphen (-)' },
        { value: '_', label: 'Underscore (_)' },
      ],
    },
    {
      id: 'lowercase',
      label: 'Lowercase',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const separator = options.separator === '_' ? '_' : '-';
    const lowercase = options.lowercase !== false;
    const output = toUrlSlug(input, separator, lowercase);

    return { output, info: `${output.length} chars` };
  },
};

export default urlSlugTool;
