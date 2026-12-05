import type { TextToolDefinition, ToolOptionValues } from '../types';

export function obfuscate(value: string, keepStart: number, keepEnd: number, mask: string, keepSpaces: boolean): string {
  const chars = [...value];
  return chars
    .map((c, i) => {
      if (i < keepStart || i >= chars.length - keepEnd) return c;
      if (keepSpaces && /\s/.test(c)) return c;
      return mask;
    })
    .join('');
}

const tool: TextToolDefinition = {
  id: 'string-obfuscator',
  name: 'Secret Masker',
  category: 'Passwords, Tokens & Auth',
  description: 'Hide most of a token, key, card or email so it can be shared safely: sk-abc…xyz → sk-a**********xyz. One value per line.',
  keywords: ['Mask Secrets (Show Only First/Last Characters)', 'string obfuscator', 'mask', 'redact', 'hide', 'secret', 'api key', 'token', 'pii'],
  kind: 'text',
  inputPlaceholder: 'Paste values to mask, one per line',
  options: [
    { id: 'start', label: 'Keep first', type: 'number', defaultValue: 4, min: 0, max: 100 },
    { id: 'end', label: 'Keep last', type: 'number', defaultValue: 4, min: 0, max: 100 },
    { id: 'mask', label: 'Mask character', type: 'text', defaultValue: '*', placeholder: '*' },
    { id: 'keepSpaces', label: 'Keep spaces', type: 'boolean', defaultValue: true },
    { id: 'perLine', label: 'Mask each line separately', type: 'boolean', defaultValue: true },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const keepStart = Math.max(0, Number(options.start) || 0);
    const keepEnd = Math.max(0, Number(options.end) || 0);
    const mask = String(options.mask || '*');
    const keepSpaces = options.keepSpaces !== false;
    const out = options.perLine === false
      ? obfuscate(input, keepStart, keepEnd, mask, true)
      : input.split(/\r?\n/).map((l) => obfuscate(l, keepStart, keepEnd, mask, keepSpaces)).join('\n');
    return { output: out };
  },
};

export default tool;
