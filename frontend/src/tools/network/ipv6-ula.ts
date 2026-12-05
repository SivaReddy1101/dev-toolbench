import { sha1 } from '@noble/hashes/legacy.js';
import type { TextToolDefinition } from '../types';

/** RFC 4193 Unique Local Address prefix from a MAC (or random bytes) and the current time. */
export function generateUla(mac: string, now = Date.now()): { prefix: string; globalId: string } {
  const macHex = mac.replace(/[^0-9a-f]/gi, '');
  const eui = new Uint8Array(8);
  if (macHex.length === 12) {
    const b = macHex.match(/../g)!.map((h) => parseInt(h, 16));
    eui.set([b[0] ^ 0x02, b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]]);
  } else {
    crypto.getRandomValues(eui);
  }
  // NTP-style 64-bit time: seconds since 1900 and a fraction
  const seconds = Math.floor(now / 1000) + 2208988800;
  const fraction = Math.floor(((now % 1000) / 1000) * 2 ** 32);
  const time = new Uint8Array(8);
  new DataView(time.buffer).setUint32(0, seconds >>> 0);
  new DataView(time.buffer).setUint32(4, fraction >>> 0);
  const digest = sha1(new Uint8Array([...time, ...eui]));
  const gid = digest.slice(-5);
  const hex = [...gid].map((b) => b.toString(16).padStart(2, '0')).join('');
  const prefix = `fd${hex.slice(0, 2)}:${hex.slice(2, 6)}:${hex.slice(6, 10)}::/48`;
  return { prefix, globalId: hex };
}

const tool: TextToolDefinition = {
  id: 'ipv6-ula-generator',
  name: 'IPv6 ULA Prefix Generator',
  category: 'IP & Network',
  description:
    'Generate a random RFC 4193 Unique Local Address prefix (fdxx:xxxx:xxxx::/48) for a private IPv6 network, with example subnets.',
  keywords: ['IPv6 Private Network Prefix (ULA) Generator', 'ipv6 ula generator', 'ula', 'unique local address', 'rfc 4193', 'fd00', 'private ipv6', 'subnet'],
  kind: 'text',
  resultView: { kind: 'fields' },
  random: true,
  generatorMode: true,
  inputMode: 'line',
  inputLabel: 'MAC (optional)',
  inputPlaceholder: 'Optional MAC address, e.g. 20:37:06:12:34:56 (random if empty)',
  options: [],
  run(input) {
    const { prefix, globalId } = generateUla(input);
    const base = prefix.replace('::/48', '');
    return {
      output: [
        `ULA prefix (/48)   ${prefix}`,
        `Global ID          ${globalId}`,
        '',
        'Example /64 subnets:',
        `  ${base}:0::/64`,
        `  ${base}:1::/64`,
        `  ${base}:ff::/64`,
        '',
        `First address      ${base}::1`,
        '65,536 subnets of /64 are available in this prefix.',
      ].join('\n'),
      info: prefix,
    };
  },
};

export default tool;
