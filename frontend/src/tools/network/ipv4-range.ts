import type { TextToolDefinition, ToolOptionValues } from '../types';
import { ipv4ToString, parseIpv4 } from './ipv4-converter';

/** Smallest list of CIDR blocks that exactly covers start..end (inclusive). */
export function rangeToCidrs(start: number, end: number): string[] {
  const out: string[] = [];
  let cur = start;
  while (cur <= end) {
    let size = 32;
    while (size > 0) {
      const mask = 2 ** (32 - (size - 1));
      if (cur % mask !== 0 || cur + mask - 1 > end) break;
      size--;
    }
    out.push(`${ipv4ToString(cur)}/${size}`);
    cur += 2 ** (32 - size);
  }
  return out;
}

const tool: TextToolDefinition = {
  id: 'ipv4-range-expander',
  name: 'IPv4 Range to CIDR Converter',
  category: 'IP & Network',
  description: 'Turn a start–end IPv4 range into the smallest set of CIDR blocks, or list every address in it. Also expands a CIDR into its range.',
  keywords: ['IPv4 Range → CIDR Blocks / Address List', 'ipv4 range expander', 'range to cidr', 'cidr', 'ip list', 'expand', 'firewall', 'allow list'],
  kind: 'text',
  resultView: { kind: 'list' },
  inputMode: 'line',
  inputLabel: 'Range',
  inputPlaceholder: '192.168.1.10 - 192.168.1.200   or   10.0.0.0/29',
  examples: [
    { label: '10.0.0.5 – 10.0.0.70', input: '10.0.0.5 - 10.0.0.70' },
    { label: '192.168.0.0/30', input: '192.168.0.0/30' },
  ],
  options: [
    {
      id: 'mode',
      label: 'Output',
      type: 'select',
      defaultValue: 'cidr',
      choices: [
        { value: 'cidr', label: 'CIDR blocks' },
        { value: 'list', label: 'Every address (max 65,536)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const s = input.trim();
    if (!s) return { output: '' };
    let start: number | null;
    let end: number | null;
    const cidr = s.match(/^([\d.]+)\/(\d{1,2})$/);
    if (cidr) {
      const base = parseIpv4(cidr[1]);
      const bits = Number(cidr[2]);
      if (base === null || bits > 32) return { output: '', error: 'Invalid CIDR.' };
      const size = 2 ** (32 - bits);
      start = Math.floor(base / size) * size;
      end = start + size - 1;
    } else {
      const parts = s.split(/\s*(?:-|–|to|,|\s)\s*/).filter(Boolean);
      if (parts.length !== 2) return { output: '', error: 'Enter two addresses separated by a dash, e.g. 10.0.0.1 - 10.0.0.50, or a CIDR like 10.0.0.0/24.' };
      start = parseIpv4(parts[0]);
      end = parseIpv4(parts[1]);
      if (start === null || end === null) return { output: '', error: 'One of the addresses is not a valid IPv4 address.' };
      if (start > end) [start, end] = [end, start];
    }
    const count = end - start + 1;
    const info = `${ipv4ToString(start)} – ${ipv4ToString(end)} · ${count.toLocaleString('en-US')} addresses`;
    if (options.mode === 'list') {
      if (count > 65536) return { output: '', error: `That is ${count.toLocaleString('en-US')} addresses; list mode stops at 65,536. Use CIDR blocks instead.` };
      const lines: string[] = [];
      for (let i = start; i <= end; i++) lines.push(ipv4ToString(i));
      return { output: lines.join('\n'), info };
    }
    const blocks = rangeToCidrs(start, end);
    return { output: blocks.join('\n'), info: `${info} · ${blocks.length} CIDR block${blocks.length === 1 ? '' : 's'}` };
  },
};

export default tool;
