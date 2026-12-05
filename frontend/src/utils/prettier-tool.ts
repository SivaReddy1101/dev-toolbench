import type { TextToolDefinition, ToolExample, ToolOption, ToolOptionValues } from '../tools/types';
import { prettierFormat, type PrettierLang } from './code-format';

interface Spec {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  /** One language, or a choice shown as a "Language" select. */
  langs: { value: PrettierLang; label: string }[];
  placeholder: string;
  examples: ToolExample[];
  /** Show JS-style options (semicolons, quotes, trailing commas). */
  jsOptions?: boolean;
  /** Default indent (PHP and Java use 4). */
  tabWidth?: number;
}

/** Build a Prettier-powered "pretty print" tool. */
export function makePrettierTool(spec: Spec): TextToolDefinition {
  const options: ToolOption[] = [];
  if (spec.langs.length > 1) {
    options.push({ id: 'lang', label: 'Language', type: 'select', defaultValue: spec.langs[0].value, choices: spec.langs });
  }
  // In Markdown the line width only matters when paragraphs are re-wrapped, so it is shown only then.
  const markdown = spec.langs.every((l) => l.value === 'markdown');
  if (markdown) {
    options.push({ id: 'proseWrap', label: 'Re-wrap long paragraphs', type: 'boolean', defaultValue: false, group: 'Layout' });
  }
  options.push(
    {
      id: 'printWidth',
      label: markdown ? 'Wrap paragraphs at' : 'Wrap lines at',
      type: 'number',
      defaultValue: markdown ? 80 : 100,
      min: 40,
      max: 240,
      group: 'Layout',
      ...(markdown ? { showWhen: { option: 'proseWrap', is: [true] } } : {}),
    },
    { id: 'tabWidth', label: 'Indent size', type: 'number', defaultValue: spec.tabWidth ?? 2, min: 1, max: 8, group: 'Layout' },
  );
  // Prettier always indents Markdown with spaces, so the tabs switch would do nothing there
  if (!markdown) options.push({ id: 'useTabs', label: 'Indent with tabs', type: 'boolean', defaultValue: false, group: 'Layout' });
  if (spec.jsOptions) {
    options.push(
      { id: 'semi', label: 'Semicolons', type: 'boolean', defaultValue: true, group: 'Style' },
      { id: 'singleQuote', label: "Single quotes ('')", type: 'boolean', defaultValue: true, group: 'Style' },
      {
        id: 'trailingComma',
        label: 'Trailing commas',
        type: 'select',
        defaultValue: 'all',
        group: 'Style',
        choices: [
          { value: 'all', label: 'Wherever allowed' },
          { value: 'es5', label: 'Objects & arrays only' },
          { value: 'none', label: 'None' },
        ],
      },
    );
  }
  return {
    id: spec.id,
    name: spec.name,
    category: 'Code Formatters',
    description: spec.description,
    keywords: spec.keywords,
    kind: 'text',
    inputPlaceholder: spec.placeholder,
    options,
    examples: spec.examples,
    async run(input: string, o: ToolOptionValues) {
      if (!input.trim()) return { output: '' };
      const lang = (String(o.lang ?? spec.langs[0].value) as PrettierLang) || spec.langs[0].value;
      try {
        const output = await prettierFormat(input, lang, {
          printWidth: Number(o.printWidth) || 100,
          tabWidth: Number(o.tabWidth) || 2,
          useTabs: Boolean(o.useTabs),
          semi: o.semi === undefined ? true : Boolean(o.semi),
          singleQuote: Boolean(o.singleQuote),
          trailingComma: (o.trailingComma as 'all' | 'es5' | 'none') ?? 'all',
          proseWrap: o.proseWrap ? 'always' : 'preserve',
        });
        return { output, info: 'Formatted with Prettier' };
      } catch (err) {
        return { output: '', error: err instanceof Error ? err.message : 'Could not format this code.' };
      }
    },
  };
}
