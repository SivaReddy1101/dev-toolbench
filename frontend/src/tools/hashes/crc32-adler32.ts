import type { TextToolDefinition, ToolOptionValues } from '../types';

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function computeAdler32(bytes: Uint8Array): number {
  const MOD_ADLER = 65521;
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % MOD_ADLER;
    b = (b + a) % MOD_ADLER;
  }
  return ((b << 16) | a) >>> 0;
}

function formatHex32(value: number, uppercase: boolean): string {
  const hex = value.toString(16).padStart(8, '0');
  return uppercase ? hex.toUpperCase() : hex;
}

const crc32Adler32Tool: TextToolDefinition = {
  id: 'crc32-adler32',
  name: 'CRC32 & Adler-32 Checksum',
  category: 'Hashes',
  description: 'Compute IEEE 802.3 CRC32 and RFC 1950 Adler-32 checksums of UTF-8 text.',
  keywords: ['CRC32 / Adler-32 Checksum', 'crc32 & adler-32 checksum', 'crc32', 'adler32', 'checksum', 'crc', 'hash'],
  kind: 'text',
  resultView: { kind: 'fields' },
  generatorMode: true,
  allowSwap: false,
  inputPlaceholder: 'Enter text to compute CRC32 / Adler-32 checksums...',
  options: [
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'both',
      choices: [
        { value: 'both', label: 'Both (CRC32 & Adler-32)' },
        { value: 'crc32', label: 'CRC32' },
        { value: 'adler32', label: 'Adler-32' },
      ],
    },
    {
      id: 'uppercase',
      label: 'Uppercase Hex',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const data = new TextEncoder().encode(input);
      const uppercase = Boolean(options.uppercase);
      const algorithm = String(options.algorithm ?? 'both');

      if (algorithm === 'crc32') {
        const crc = computeCrc32(data);
        return { output: formatHex32(crc, uppercase), info: `Decimal: ${crc}` };
      }
      if (algorithm === 'adler32') {
        const adler = computeAdler32(data);
        return { output: formatHex32(adler, uppercase), info: `Decimal: ${adler}` };
      }

      const crc = computeCrc32(data);
      const adler = computeAdler32(data);
      const lines = [
        `CRC32:    ${formatHex32(crc, uppercase)} (${crc})`,
        `Adler-32: ${formatHex32(adler, uppercase)} (${adler})`,
      ];
      return { output: lines.join('\n'), info: `${data.length} UTF-8 bytes` };
    } catch {
      return {
        output: '',
        error: 'Failed to compute checksum.',
      };
    }
  },
};

export default crc32Adler32Tool;
