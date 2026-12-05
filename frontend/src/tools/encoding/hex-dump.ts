import type { TextToolDefinition, ToolOptionValues } from '../types';

export function hexDump(bytes: Uint8Array, width: number): string {
  const lines: string[] = [];
  for (let off = 0; off < bytes.length; off += width) {
    const chunk = bytes.slice(off, off + width);
    const hex = [...chunk].map((b) => b.toString(16).padStart(2, '0'));
    const half = width / 2;
    const hexStr = (hex.slice(0, half).join(' ') + '  ' + hex.slice(half).join(' ')).padEnd(width * 3 + 1);
    const ascii = [...chunk].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    lines.push(`${off.toString(16).padStart(8, '0')}  ${hexStr} |${ascii}|`);
  }
  lines.push(bytes.length.toString(16).padStart(8, '0'));
  return lines.join('\n');
}

const tool: TextToolDefinition = {
  id: 'hex-dump',
  name: 'Hex Dump Viewer',
  category: 'Encoding & Decoding',
  description: 'Show text (or a loaded file) as a classic hexdump -C view: offset, hex bytes and printable characters.',
  keywords: ['View Bytes as Hex (Hex Dump)', 'hex dump viewer', 'hexdump', 'xxd', 'hex', 'bytes', 'binary', 'dump', 'od'],
  kind: 'text',
  allowSwap: false,
  inputPlaceholder: 'Paste text or use Load file...',
  options: [
    {
      id: 'width',
      label: 'Bytes per row',
      type: 'select',
      defaultValue: '16',
      choices: [
        { value: '8', label: '8' },
        { value: '16', label: '16' },
        { value: '32', label: '32' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const bytes = new TextEncoder().encode(input);
    return { output: hexDump(bytes, Number(options.width) || 16), info: `${bytes.length} bytes (UTF-8)` };
  },
};

export default tool;
