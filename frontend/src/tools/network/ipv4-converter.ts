import type { TextToolDefinition } from '../types';

export function parseIpv4(input: string): number | null {
  const s = input.trim();
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    return n <= 0xffffffff ? n : null;
  }
  if (/^0x[0-9a-f]{1,8}$/i.test(s)) return parseInt(s, 16);
  const parts = s.split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p) || Number(p) > 255) return null;
    n = n * 256 + Number(p);
  }
  return n >>> 0;
}

export function ipv4ToString(n: number): string {
  return [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
}

const tool: TextToolDefinition = {
  id: 'ipv4-converter',
  name: 'IPv4 Address Converter',
  category: 'IP & Network',
  description: 'Show an IPv4 address as a decimal number, hex, binary, IPv6-mapped address and reverse-DNS name. Accepts dotted, decimal or 0x hex input.',
  keywords: ['IPv4 Address Converter (Decimal, Hex, Binary, IPv6)', 'ipv4 address converter', 'ip to decimal', 'ip to hex', 'ip to binary', 'ipv6 mapped', 'reverse dns', 'in-addr.arpa', 'long ip'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  inputLabel: 'IPv4',
  inputPlaceholder: '192.168.1.1  or  3232235777  or  0xC0A80101',
  examples: [
    { label: '192.168.1.1', input: '192.168.1.1' },
    { label: '3232235777', input: '3232235777' },
    { label: '0x08080808', input: '0x08080808' },
  ],
  options: [],
  run(input) {
    if (!input.trim()) return { output: '' };
    const n = parseIpv4(input);
    if (n === null) return { output: '', error: 'Enter an IPv4 address such as 192.168.1.1, a number up to 4294967295, or 0x hex.' };
    const dotted = ipv4ToString(n);
    const octets = dotted.split('.').map(Number);
    const hex = n.toString(16).toUpperCase().padStart(8, '0');
    const rows: [string, string][] = [
      ['Dotted decimal', dotted],
      ['Decimal (integer)', String(n)],
      ['Hexadecimal', `0x${hex}`],
      ['Dotted hex', octets.map((o) => o.toString(16).toUpperCase().padStart(2, '0')).join('.')],
      ['Binary', octets.map((o) => o.toString(2).padStart(8, '0')).join('.')],
      ['Octal', octets.map((o) => `0${o.toString(8)}`).join('.')],
      ['IPv6 (mapped)', `::ffff:${hex.slice(0, 4).toLowerCase()}:${hex.slice(4).toLowerCase()}`],
      ['IPv6 (mapped, dotted)', `::ffff:${dotted}`],
      ['IPv6 6to4 prefix', `2002:${hex.slice(0, 4).toLowerCase()}:${hex.slice(4).toLowerCase()}::/48`],
      ['Reverse DNS', `${[...octets].reverse().join('.')}.in-addr.arpa`],
      ['Class', octets[0] < 128 ? 'A' : octets[0] < 192 ? 'B' : octets[0] < 224 ? 'C' : octets[0] < 240 ? 'D (multicast)' : 'E (reserved)'],
    ];
    const width = Math.max(...rows.map((r) => r[0].length));
    return { output: rows.map(([k, v]) => `${k.padEnd(width)}  ${v}`).join('\n'), info: dotted };
  },
};

export default tool;
