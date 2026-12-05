import type { TextToolDefinition, ToolOptionValues } from '../types';

export function base64ToHex(b64: string): string {
  const clean = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  let bin: string;
  try {
    bin = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4));
  } catch {
    throw new Error('This is not valid Base64.');
  }
  return [...bin].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
}

export function hexToBase64(hex: string): string {
  const clean = hex.replace(/^0x/i, '').replace(/[\s:,-]|0x/gi, '');
  if (!/^[0-9a-f]*$/i.test(clean) || clean.length % 2) throw new Error('Hex must be pairs of 0-9 / a-f characters.');
  let bin = '';
  for (let i = 0; i < clean.length; i += 2) bin += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
  return btoa(bin);
}

const tool: TextToolDefinition = {
  id: 'base64-hex',
  name: 'Base64 to Hex Converter',
  category: 'Encoding & Decoding',
  description: 'Convert binary data between Base64 (or Base64URL) and hexadecimal, e.g. for keys, hashes and signatures.',
  keywords: ['Base64 ↔ Hex', 'base64', 'hex', 'hexadecimal', 'bytes', 'convert', 'base64url', 'key'],
  kind: 'text',
  inputPlaceholder: 'SGVsbG8=  or  48656c6c6f',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'b64-hex', label: 'Base64 → Hex' },
        { value: 'hex-b64', label: 'Hex → Base64' },
      ],
    },
    {
      id: 'hexStyle', showWhen: { option: 'mode', is: ['auto', 'b64-hex'] },
      label: 'Hex style',
      type: 'select',
      defaultValue: 'plain',
      choices: [
        { value: 'plain', label: 'abcd12' },
        { value: 'upper', label: 'ABCD12' },
        { value: 'spaced', label: 'ab cd 12' },
        { value: 'colon', label: 'ab:cd:12' },
        { value: '0x', label: '0xab, 0xcd' },
      ],
    },
    { id: 'urlSafe', showWhen: { option: 'mode', is: ['auto', 'hex-b64'] }, label: 'Base64URL output', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    const t = input.trim();
    if (!t) return { output: '' };
    let mode = String(options.mode ?? 'auto');
    if (mode === 'auto') mode = /^(0x)?[0-9a-f\s:,-]+$/i.test(t) && t.replace(/[\s:,-]|0x/gi, '').length % 2 === 0 ? 'hex-b64' : 'b64-hex';
    try {
      if (mode === 'hex-b64') {
        let out = hexToBase64(t);
        if (options.urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return { output: out, info: 'Hex → Base64' };
      }
      const hex = base64ToHex(t);
      const pairs = hex.match(/../g) ?? [];
      const style = String(options.hexStyle ?? 'plain');
      const out =
        style === 'upper' ? hex.toUpperCase() : style === 'spaced' ? pairs.join(' ') : style === 'colon' ? pairs.join(':') : style === '0x' ? pairs.map((p) => '0x' + p).join(', ') : hex;
      return { output: out, info: `Base64 → Hex · ${pairs.length} bytes` };
    } catch (e) {
      return { output: '', error: (e as Error).message };
    }
  },
};

export default tool;
