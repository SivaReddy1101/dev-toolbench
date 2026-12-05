import type { TextToolDefinition } from '../types';

function parseIpv4ToUint32(ip: string): number {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) {
    throw new Error(`Invalid IPv4 address "${ip}". Expected 4 octets separated by dots.`);
  }
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      throw new Error(`Invalid IPv4 octet "${part}".`);
    }
    if (part.length > 1 && part.startsWith('0')) {
      throw new Error(`Invalid IPv4 octet "${part}" (leading zeros are not allowed).`);
    }
    const octet = Number(part);
    if (octet < 0 || octet > 255) {
      throw new Error(`IPv4 octet "${part}" is out of range (0-255).`);
    }
    num = ((num << 8) | octet) >>> 0;
  }
  return num;
}

function uint32ToIpv4(n: number): string {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff].join('.');
}

function uint32ToBinaryDotted(n: number): string {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
    .map((o) => o.toString(2).padStart(8, '0'))
    .join('.');
}

function netmaskToPrefix(mask: number): number {
  let prefix = 0;
  let seenZero = false;
  for (let bit = 31; bit >= 0; bit -= 1) {
    const isOne = ((mask >>> bit) & 1) === 1;
    if (isOne) {
      if (seenZero) {
        throw new Error('Netmask bits are not contiguous.');
      }
      prefix += 1;
    } else {
      seenZero = true;
    }
  }
  return prefix;
}

function parseCidrOrMask(input: string): { ip: number; prefix: number } {
  const trimmed = input.trim();
  if (trimmed.includes('/')) {
    const slashParts = trimmed.split('/');
    if (slashParts.length !== 2) {
      throw new Error('Invalid CIDR notation. Expected format like 192.168.1.0/24.');
    }
    const ip = parseIpv4ToUint32(slashParts[0]);
    const prefixStr = slashParts[1].trim();
    if (!/^\d+$/.test(prefixStr)) {
      throw new Error(`Invalid CIDR prefix "/${prefixStr}". Expected a number from 0 to 32.`);
    }
    const prefix = Number(prefixStr);
    if (prefix < 0 || prefix > 32) {
      throw new Error(`CIDR prefix /${prefix} is out of range (0-32).`);
    }
    return { ip, prefix };
  }

  const spaceParts = trimmed.split(/\s+/);
  if (spaceParts.length === 2) {
    const ip = parseIpv4ToUint32(spaceParts[0]);
    const mask = parseIpv4ToUint32(spaceParts[1]);
    const prefix = netmaskToPrefix(mask);
    return { ip, prefix };
  }

  throw new Error('Enter an IPv4 CIDR (e.g. 192.168.1.10/24) or IP + netmask (e.g. 192.168.1.10 255.255.255.0).');
}

const tool: TextToolDefinition = {
  id: 'ip-cidr',
  name: 'Subnet Calculator (CIDR)',
  category: 'IP & Network',
  description: 'Calculate network, broadcast, netmask, wildcard, usable host range, and host count from an IPv4 CIDR.',
  keywords: ['IP Subnet Calculator (CIDR)', 'ipv4 subnet / cidr calculator', 'ip', 'ipv4', 'cidr', 'subnet', 'netmask', 'broadcast', 'wildcard', 'network'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  allowSwap: false,
  inputLabel: 'IPv4 CIDR or IP + Netmask',
  outputLabel: 'Subnet Details',
  inputPlaceholder: '192.168.1.42/24',
  outputPlaceholder: 'Subnet calculation results will appear here...',
  options: [],
  run: (input) => {
    if (!input.trim()) return { output: '' };

    try {
      const { ip, prefix } = parseCidrOrMask(input);
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      const wildcard = (~mask) >>> 0;
      const network = (ip & mask) >>> 0;
      const broadcast = (network | wildcard) >>> 0;
      const totalAddresses = 2 ** (32 - prefix);

      let firstHost: string;
      let lastHost: string;
      let usableHosts: number;

      if (prefix === 32) {
        firstHost = uint32ToIpv4(network);
        lastHost = uint32ToIpv4(network);
        usableHosts = 1;
      } else if (prefix === 31) {
        firstHost = uint32ToIpv4(network);
        lastHost = uint32ToIpv4(broadcast);
        usableHosts = 2;
      } else {
        firstHost = uint32ToIpv4((network + 1) >>> 0);
        lastHost = uint32ToIpv4((broadcast - 1) >>> 0);
        usableHosts = totalAddresses - 2;
      }

      const lines = [
        `CIDR:             ${uint32ToIpv4(network)}/${prefix}`,
        `Input IP:         ${uint32ToIpv4(ip)}`,
        `Network Address:  ${uint32ToIpv4(network)}`,
        `Broadcast:        ${uint32ToIpv4(broadcast)}`,
        `Netmask:          ${uint32ToIpv4(mask)} (/${prefix})`,
        `Wildcard Mask:    ${uint32ToIpv4(wildcard)}`,
        `First Usable:     ${firstHost}`,
        `Last Usable:      ${lastHost}`,
        `Usable Hosts:     ${usableHosts.toLocaleString('en-US')}`,
        `Total Addresses:  ${totalAddresses.toLocaleString('en-US')}`,
        `Binary Netmask:   ${uint32ToBinaryDotted(mask)}`,
      ];

      return { output: lines.join('\n') };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Invalid IPv4 CIDR input.',
      };
    }
  },
};

export default tool;
