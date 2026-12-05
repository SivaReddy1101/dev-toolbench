import type { TextToolDefinition } from '../types';

function parseIpv4Part(ipv4: string): [number, number] {
  const parts = ipv4.split('.');
  if (parts.length !== 4) {
    throw new Error(`Invalid embedded IPv4 address "${ipv4}".`);
  }
  const octets = parts.map((p) => {
    if (!/^\d+$/.test(p) || (p.length > 1 && p.startsWith('0'))) {
      throw new Error(`Invalid IPv4 octet "${p}" in IPv6 address.`);
    }
    const n = Number(p);
    if (n < 0 || n > 255) {
      throw new Error(`IPv4 octet "${p}" out of range (0-255).`);
    }
    return n;
  });
  return [(octets[0] << 8) | octets[1], (octets[2] << 8) | octets[3]];
}

export function parseIpv6Hextets(rawInput: string): { hextets: number[]; prefix: string | null } {
  const trimmed = rawInput.trim();
  let addrPart = trimmed;
  let prefix: string | null = null;

  const slashIdx = trimmed.indexOf('/');
  if (slashIdx !== -1) {
    addrPart = trimmed.slice(0, slashIdx);
    const pStr = trimmed.slice(slashIdx + 1);
    if (!/^\d+$/.test(pStr) || Number(pStr) < 0 || Number(pStr) > 128) {
      throw new Error(`Invalid IPv6 prefix "/${pStr}". Expected 0-128.`);
    }
    prefix = pStr;
  }

  // Strip optional brackets [2001:db8::1]
  if (addrPart.startsWith('[') && addrPart.endsWith(']')) {
    addrPart = addrPart.slice(1, -1);
  }

  const doubleColonMatches = addrPart.match(/::/g);
  if (doubleColonMatches && doubleColonMatches.length > 1) {
    throw new Error('Invalid IPv6 address: "::" can appear at most once.');
  }

  const hasDoubleColon = addrPart.includes('::');
  const [leftRaw, rightRaw] = hasDoubleColon ? addrPart.split('::') : [addrPart, ''];

  const parseSide = (side: string, allowIpv4Tail: boolean): number[] => {
    if (!side) return [];
    const tokens = side.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i];
      if (!tok) {
        throw new Error('Invalid IPv6 address: unexpected empty group.');
      }
      if (tok.includes('.')) {
        if (!allowIpv4Tail || i !== tokens.length - 1) {
          throw new Error('Embedded IPv4 address may only appear at the end of an IPv6 address.');
        }
        const [hi, lo] = parseIpv4Part(tok);
        out.push(hi, lo);
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(tok)) {
          throw new Error(`Invalid IPv6 hextet "${tok}". Expected 1-4 hex digits.`);
        }
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  const left = parseSide(leftRaw, !hasDoubleColon);
  const right = hasDoubleColon ? parseSide(rightRaw, true) : [];

  if (hasDoubleColon) {
    const missing = 8 - (left.length + right.length);
    if (missing < 1) {
      throw new Error('Invalid IPv6 address: too many groups around "::".');
    }
    return {
      hextets: [...left, ...new Array<number>(missing).fill(0), ...right],
      prefix,
    };
  }

  if (left.length !== 8) {
    throw new Error(`Invalid IPv6 address: expected 8 groups, got ${left.length}.`);
  }
  return { hextets: left, prefix };
}

export function expandIpv6(hextets: number[]): string {
  return hextets.map((h) => h.toString(16).padStart(4, '0')).join(':');
}

export function compressIpv6(hextets: number[]): string {
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;

  for (let i = 0; i < hextets.length; i += 1) {
    if (hextets[i] === 0) {
      if (curStart === -1) {
        curStart = i;
        curLen = 1;
      } else {
        curLen += 1;
      }
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  const hex = hextets.map((h) => h.toString(16));
  if (bestLen < 2) {
    return hex.join(':');
  }

  const before = hex.slice(0, bestStart).join(':');
  const after = hex.slice(bestStart + bestLen).join(':');
  return `${before}::${after}`;
}

const tool: TextToolDefinition = {
  id: 'ipv6-tools',
  name: 'IPv6 Expander & Shortener',
  category: 'IP & Network',
  description: 'Expand compressed IPv6 addresses to full 32-hex form or compress them according to RFC 5952.',
  keywords: ['IPv6 Expand / Shorten', 'ipv6 expand & compress', 'ipv6', 'expand', 'compress', 'rfc5952', 'ip', 'network'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  inputLabel: 'IPv6 Address',
  outputLabel: 'Result',
  inputPlaceholder: '2001:db8:0:0:1::1',
  outputPlaceholder: 'Expanded and compressed IPv6 forms will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'both',
      choices: [
        { value: 'both', label: 'Both (Expand & Compress)' },
        { value: 'expand', label: 'Expand Only' },
        { value: 'compress', label: 'Compress Only (RFC 5952)' },
      ],
    },
  ],
  run: (input, options) => {
    if (!input.trim()) return { output: '' };
    const mode = String(options.mode ?? 'both');

    try {
      const { hextets, prefix } = parseIpv6Hextets(input);
      const suffix = prefix !== null ? `/${prefix}` : '';
      const expanded = `${expandIpv6(hextets)}${suffix}`;
      const compressed = `${compressIpv6(hextets)}${suffix}`;

      if (mode === 'expand') return { output: expanded };
      if (mode === 'compress') return { output: compressed };
      return {
        output: `Expanded:   ${expanded}\nCompressed: ${compressed}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Invalid IPv6 address.',
      };
    }
  },
};

export default tool;
