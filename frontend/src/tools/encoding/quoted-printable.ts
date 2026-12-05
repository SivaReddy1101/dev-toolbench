import type { TextToolDefinition, ToolOptionValues } from '../types';

export function qpEncode(text: string): string {
  const bytes = new TextEncoder().encode(text.replace(/\r?\n/g, '\r\n'));
  const lines: string[] = [];
  let line = '';
  const push = (chunk: string) => {
    if (line.length + chunk.length > 75) {
      lines.push(line + '=');
      line = '';
    }
    line += chunk;
  };
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 13 && bytes[i + 1] === 10) {
      // encode trailing space/tab before a line break
      line = line.replace(/[ \t]$/, (c) => '=' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
      lines.push(line);
      line = '';
      i++;
      continue;
    }
    if ((b >= 33 && b <= 126 && b !== 61) || b === 32 || b === 9) push(String.fromCharCode(b));
    else push('=' + b.toString(16).toUpperCase().padStart(2, '0'));
  }
  lines.push(line.replace(/[ \t]$/, (c) => '=' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')));
  return lines.join('\n');
}

export function qpDecode(text: string): string {
  const joined = text.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < joined.length; i++) {
    const c = joined[i];
    if (c === '=' && /^[0-9A-Fa-f]{2}$/.test(joined.slice(i + 1, i + 3))) {
      bytes.push(parseInt(joined.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(...new TextEncoder().encode(c));
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

const tool: TextToolDefinition = {
  id: 'quoted-printable',
  name: 'Quoted-Printable Encoder & Decoder',
  category: 'Encoding & Decoding',
  description: 'Encode or decode e-mail Quoted-Printable text (=C3=A9 style), as found in .eml files and MIME parts.',
  keywords: ['Email Quoted-Printable Encode / Decode', 'quoted-printable encode / decode', 'quoted-printable', 'qp', 'email', 'mime', 'eml', '=3D', 'decode'],
  kind: 'text',
  inputPlaceholder: 'Caf=C3=A9 =E2=82=AC5',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect' },
        { value: 'encode', label: 'Encode' },
        { value: 'decode', label: 'Decode' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    let mode = String(options.mode ?? 'auto');
    if (mode === 'auto') mode = /=[0-9A-F]{2}|=\r?\n/.test(input) ? 'decode' : 'encode';
    return mode === 'decode' ? { output: qpDecode(input), info: 'Decoded' } : { output: qpEncode(input), info: 'Encoded' };
  },
};

export default tool;
