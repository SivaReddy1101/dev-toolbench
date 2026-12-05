import type { TextToolDefinition } from '../types';
import { compressIpv6, expandIpv6, parseIpv6Hextets } from './ipv6-tools';

function parseIpv4Octets(ip: string): number[] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part) || (part.length > 1 && part.startsWith('0'))) {
      return null;
    }
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    octets.push(n);
  }
  return octets;
}

function classifyIpv4(octets: number[]): { scope: string; rfc: string } {
  const [a, b, c] = octets;

  if (a === 127) {
    return { scope: 'Loopback', rfc: 'RFC 1122 (127.0.0.0/8)' };
  }
  if (a === 10) {
    return { scope: 'Private (RFC 1918)', rfc: 'RFC 1918 (10.0.0.0/8)' };
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return { scope: 'Private (RFC 1918)', rfc: 'RFC 1918 (172.16.0.0/12)' };
  }
  if (a === 192 && b === 168) {
    return { scope: 'Private (RFC 1918)', rfc: 'RFC 1918 (192.168.0.0/16)' };
  }
  if (a === 169 && b === 254) {
    return { scope: 'Link-Local', rfc: 'RFC 3927 (169.254.0.0/16)' };
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return { scope: 'Shared / CGNAT', rfc: 'RFC 6598 (100.64.0.0/10)' };
  }
  if (a === 0) {
    return { scope: 'Unspecified / This Network', rfc: 'RFC 1122 (0.0.0.0/8)' };
  }
  if (a === 255 && b === 255 && c === 255 && octets[3] === 255) {
    return { scope: 'Limited Broadcast', rfc: 'RFC 919 (255.255.255.255)' };
  }
  if (a >= 224 && a <= 239) {
    return { scope: 'Multicast', rfc: 'RFC 5771 (224.0.0.0/4)' };
  }
  if (a >= 240) {
    return { scope: 'Reserved / Future Use', rfc: 'RFC 1112 (240.0.0.0/4)' };
  }
  if (
    (a === 192 && b === 0 && c === 2) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  ) {
    return { scope: 'Documentation (TEST-NET)', rfc: 'RFC 5737' };
  }
  return { scope: 'Public (Globally Routable)', rfc: 'Global Unicast' };
}

function classifyIpv6(hextets: number[]): { scope: string; rfc: string } {
  const isAllZero = hextets.every((h) => h === 0);
  if (isAllZero) {
    return { scope: 'Unspecified', rfc: 'RFC 4291 (::/128)' };
  }
  const isLoopback = hextets.slice(0, 7).every((h) => h === 0) && hextets[7] === 1;
  if (isLoopback) {
    return { scope: 'Loopback', rfc: 'RFC 4291 (::1/128)' };
  }
  if ((hextets[0] & 0xfe00) === 0xfc00) {
    return { scope: 'Private / Unique Local (ULA)', rfc: 'RFC 4193 (fc00::/7)' };
  }
  if ((hextets[0] & 0xffc0) === 0xfe80) {
    return { scope: 'Link-Local', rfc: 'RFC 4291 (fe80::/10)' };
  }
  if ((hextets[0] & 0xff00) === 0xff00) {
    return { scope: 'Multicast', rfc: 'RFC 4291 (ff00::/8)' };
  }
  if (hextets[0] === 0x2001 && hextets[1] === 0x0db8) {
    return { scope: 'Documentation', rfc: 'RFC 3849 (2001:db8::/32)' };
  }
  if (
    hextets.slice(0, 5).every((h) => h === 0) &&
    hextets[5] === 0xffff
  ) {
    return { scope: 'IPv4-Mapped IPv6', rfc: 'RFC 4291 (::ffff:0:0/96)' };
  }
  if ((hextets[0] & 0xe000) === 0x2000) {
    return { scope: 'Public (Global Unicast)', rfc: 'RFC 4291 (2000::/3)' };
  }
  return { scope: 'Reserved / Special-Purpose', rfc: 'IANA Special-Purpose' };
}

const tool: TextToolDefinition = {
  id: 'ip-validator',
  name: 'IP Address Validator',
  category: 'IP & Network',
  description: 'Validate IPv4 and IPv6 addresses and classify them (loopback, private RFC 1918, link-local, public, etc.).',
  keywords: ['Check IP Addresses (IPv4 / IPv6)', 'ipv4 / ipv6 validator & classifier', 'ip', 'ipv4', 'ipv6', 'validate', 'rfc1918', 'private', 'loopback', 'link-local', 'public'],
  kind: 'text',
  resultView: { kind: 'cards' },
  inputMode: 'compact',
  allowSwap: false,
  inputLabel: 'IP Address(es)',
  outputLabel: 'Validation & Classification',
  inputPlaceholder: '192.168.1.1\n127.0.0.1\n8.8.8.8\nfe80::1',
  outputPlaceholder: 'Validation and classification results will appear here...',
  options: [],
  run: (input) => {
    const lines = input
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return { output: '' };

    const results: string[] = [];
    let invalidCount = 0;

    for (const raw of lines) {
      const octets = parseIpv4Octets(raw);
      if (octets) {
        const info = classifyIpv4(octets);
        results.push(
          `${raw}\n  Valid:   Yes (IPv4)\n  Scope:   ${info.scope}\n  Range:   ${info.rfc}`,
        );
        continue;
      }

      if (raw.includes(':')) {
        try {
          const { hextets, prefix } = parseIpv6Hextets(raw);
          if (prefix !== null) {
            throw new Error('Provide a plain IP address without a CIDR /prefix.');
          }
          const info = classifyIpv6(hextets);
          results.push(
            `${raw}\n  Valid:      Yes (IPv6)\n  Scope:      ${info.scope}\n  Range:      ${info.rfc}\n  Compressed: ${compressIpv6(hextets)}\n  Expanded:   ${expandIpv6(hextets)}`,
          );
          continue;
        } catch (err) {
          invalidCount += 1;
          const msg = err instanceof Error ? err.message : 'Invalid IPv6 address.';
          results.push(`${raw}\n  Valid:   No\n  Reason:  ${msg}`);
          continue;
        }
      }

      invalidCount += 1;
      results.push(`${raw}\n  Valid:   No\n  Reason:  Not a valid IPv4 or IPv6 address.`);
    }

    if (lines.length === 1 && invalidCount === 1) {
      return {
        output: '',
        error: `Invalid IP address "${lines[0]}".`,
      };
    }

    return {
      output: results.join('\n\n'),
      info: `${lines.length - invalidCount} valid, ${invalidCount} invalid`,
    };
  },
};

export default tool;
