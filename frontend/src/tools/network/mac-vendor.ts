import type { TextToolDefinition } from '../types';

let dbP: Promise<Record<string, string>> | null = null;
const loadDb = () => (dbP ??= import('oui-data').then((m) => (m as { default: Record<string, string> }).default));

/** Normalise any MAC notation (00:1A:2B…, 00-1a-2b…, 001a.2b3c…, 001A2B) to 12 (or 6+) hex digits. */
export function macHex(raw: string): string | null {
  const hex = raw.trim().replace(/[\s:.\-]/g, '').toUpperCase();
  return /^[0-9A-F]{6,12}$/.test(hex) ? hex : null;
}

const tool: TextToolDefinition = {
  id: 'mac-vendor',
  name: 'MAC Address Vendor Lookup',
  category: 'IP & Network',
  description:
    'Find the manufacturer of a network card or device from its MAC address, using the IEEE OUI list (offline, ~38,000 vendors). Also says if the address is random/locally set (common on phones) or a multicast address. One MAC per line, any format.',
  keywords: ['MAC Address Vendor Lookup (Who Made This Device?)', 'mac vendor lookup', 'oui lookup', 'mac address manufacturer', 'who made this device', 'ieee oui', 'mac lookup', 'arp table vendor'],
  kind: 'text',
  resultView: { kind: 'cards' },
  inputMode: 'compact',
  inputPlaceholder: '00:1A:2B:3C:4D:5E\nf4-92-bf-12-34-56\n3c52.821a.7b90',
  options: [],
  examples: [{ label: 'Some MACs', input: '00:00:0C:12:34:56\n3C:52:82:1A:7B:90\n00-50-56-C0-00-08\nDA:A1:19:00:00:01\n01:00:5E:00:00:FB' }],
  reference: [
    {
      title: 'Reading a MAC address',
      rows: [
        ['The first 3 bytes (OUI) identify the manufacturer; the last 3 are the device’s own number.'],
        ['If the 2nd hex digit is 2, 6, A or E, the address is “locally administered”: usually a random MAC chosen by a phone or a virtual machine, so no vendor can be found.'],
        ['If the 2nd hex digit is odd (1, 3, 5…), it is a multicast/group address, not a single device.'],
      ],
    },
  ],
  async run(input: string) {
    const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return { output: '' };
    const db = await loadDb();
    const out = lines.map((line) => {
      const hex = macHex(line);
      if (!hex) return `✗ ${line}\n  not a MAC address (needs at least 6 hex digits)`;
      const first = parseInt(hex.slice(0, 2), 16);
      const local = (first & 0b10) !== 0;
      const multicast = (first & 0b1) !== 0;
      const pretty = hex.match(/../g)!.join(':');
      const entry = db[hex.slice(0, 6)];
      const [vendor, ...addr] = (entry ?? '').split('\n');
      const notes = [local && 'locally administered (often a random/private MAC)', multicast && 'multicast / group address'].filter(Boolean);
      return [
        `${entry ? '✓' : '?'} ${pretty}`,
        `  Vendor   ${entry ? vendor : local ? 'none: this is a random or locally set address' : 'not in the IEEE list (or a newer/smaller block)'}`,
        ...(addr.length ? [`  Address  ${addr.filter(Boolean).join(', ')}`] : []),
        `  OUI      ${hex.slice(0, 6).match(/../g)!.join(':')}`,
        ...(notes.length ? [`  Note     ${notes.join('; ')}`] : []),
      ].join('\n');
    });
    return { output: out.join('\n\n') };
  },
};

export default tool;
