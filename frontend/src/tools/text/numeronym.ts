import type { TextToolDefinition } from '../types';

export function numeronym(word: string): string {
  const w = word.trim();
  return w.length <= 3 ? w : `${w[0]}${w.length - 2}${w[w.length - 1]}`;
}

const tool: TextToolDefinition = {
  id: 'numeronym-generator',
  name: 'Numeronym Generator (i18n, k8s)',
  category: 'Text Editing',
  description: 'Shorten words to numeronyms: first letter, number of letters in between, last letter (internationalization → i18n). One word or phrase per line.',
  keywords: ['Numeronym Maker (i18n, k8s, a11y)', 'numeronym generator', 'i18n', 'k8s', 'a11y', 'l10n', 'abbreviation'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'internationalization\nkubernetes\naccessibility',
  options: [],
  run(input) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    return { output: lines.map((l) => l.trim().split(/\s+/).map(numeronym).join(' ')).join('\n') };
  },
};

export default tool;
