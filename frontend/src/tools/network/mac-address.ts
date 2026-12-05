import type { TextToolDefinition, ToolOptionValues } from '../types';

function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

export function formatMac(bytes: number[], sep: string, upper: boolean): string {
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0'));
  let out: string;
  if (sep === 'cisco') out = [hex.slice(0, 2).join(''), hex.slice(2, 4).join(''), hex.slice(4, 6).join('')].join('.');
  else out = hex.join(sep === 'none' ? '' : sep);
  return upper ? out.toUpperCase() : out;
}

const tool: TextToolDefinition = {
  id: 'mac-address-generator',
  name: 'MAC Address Generator',
  category: 'IP & Network',
  description:
    'Generate random MAC addresses (with an optional vendor prefix, locally administered / unicast bits set correctly) or reformat MACs you paste: colons, dashes, Cisco dots, upper or lower case.',
  keywords: ['MAC Address Generator & Formatter', 'mac address generator', 'mac', 'random mac', 'oui', 'format mac', 'cisco', 'hardware address', 'eui-48'],
  kind: 'text',
  resultView: { kind: 'list' },
  random: true,
  generatorMode: true,
  inputPlaceholder: 'Leave empty to generate, or paste MAC addresses (one per line) to reformat them',
  options: [
    { id: 'count', label: 'How many', type: 'number', defaultValue: 10, min: 1, max: 1000 },
    { id: 'prefix', label: 'Prefix (vendor OUI, optional)', type: 'text', defaultValue: '', placeholder: '00:1A:2B' },
    {
      id: 'sep',
      label: 'Separator',
      type: 'select',
      defaultValue: ':',
      choices: [
        { value: ':', label: '00:1a:2b:3c:4d:5e' },
        { value: '-', label: '00-1a-2b-3c-4d-5e' },
        { value: 'cisco', label: '001a.2b3c.4d5e (Cisco)' },
        { value: 'none', label: '001a2b3c4d5e' },
      ],
    },
    { id: 'upper', label: 'Upper case', type: 'boolean', defaultValue: true },
    { id: 'local', label: 'Locally administered (safe for VMs)', type: 'boolean', defaultValue: true },
  ],
  run(input: string, options: ToolOptionValues) {
    const sep = String(options.sep ?? ':');
    const upper = options.upper !== false;
    if (input.trim()) {
      const lines = input.split(/\r?\n/).filter((l) => l.trim());
      const out = lines.map((l) => {
        const hex = l.replace(/[^0-9a-f]/gi, '');
        if (hex.length !== 12) return `# not a MAC: ${l.trim()}`;
        return formatMac(hex.match(/../g)!.map((h) => parseInt(h, 16)), sep, upper);
      });
      return { output: out.join('\n'), info: `Reformatted ${lines.length}` };
    }
    const count = Math.max(1, Math.min(1000, Number(options.count) || 10));
    const prefixHex = String(options.prefix ?? '').replace(/[^0-9a-f]/gi, '').slice(0, 10);
    if (prefixHex.length % 2) return { output: '', error: 'The prefix must be whole bytes, e.g. 00:1A:2B.' };
    const prefix = (prefixHex.match(/../g) ?? []).map((h) => parseInt(h, 16));
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      const bytes = [...prefix, ...randomBytes(6 - prefix.length)];
      if (!prefix.length) {
        bytes[0] &= 0xfe; // unicast
        if (options.local !== false) bytes[0] |= 0x02;
        else bytes[0] &= 0xfd;
      }
      out.push(formatMac(bytes, sep, upper));
    }
    return { output: out.join('\n'), info: prefix.length ? `Prefix ${formatMac(prefix, sep, upper)}` : 'Random unicast addresses' };
  },
};

export default tool;
