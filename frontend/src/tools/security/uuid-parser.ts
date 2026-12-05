import type { TextToolDefinition, ToolOptionValues } from '../types';

const GREGORIAN_EPOCH_OFFSET_100NS = 122_192_928_000_000_000n;

function normalizeUuid(raw: string): string {
  let s = raw.trim().toLowerCase();
  if (s.startsWith('urn:uuid:')) {
    s = s.slice('urn:uuid:'.length);
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    s = s.slice(1, -1);
  }

  const compact = s.replace(/-/g, '');
  if (!/^[0-9a-f]{32}$/.test(compact)) {
    throw new Error('Invalid UUID. Expected 32 hexadecimal characters (with or without hyphens).');
  }

  // If hyphens were provided, ensure standard 8-4-4-4-12 positions
  if (s.includes('-') && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) {
    throw new Error('Invalid UUID hyphen placement. Expected 8-4-4-4-12 format.');
  }

  return `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`;
}

function getVariantLabel(variantByte: number): string {
  if ((variantByte & 0x80) === 0) {
    return 'NCS backward compatibility (0xx)';
  }
  if ((variantByte & 0xc0) === 0x80) {
    return 'RFC 4122 / RFC 9562 (10x)';
  }
  if ((variantByte & 0xe0) === 0xc0) {
    return 'Microsoft GUID backward compatibility (110)';
  }
  return 'Reserved for future definition (111)';
}

function formatMac(hex12: string): string {
  return hex12.match(/.{2}/g)?.join(':') ?? hex12;
}

function gregorian100nsToIso(ticks100ns: bigint): string {
  const unixMs = Number((ticks100ns - GREGORIAN_EPOCH_OFFSET_100NS) / 10_000n);
  return new Date(unixMs).toISOString();
}

const uuidParserTool: TextToolDefinition = {
  id: 'uuid-parser',
  name: 'UUID Decoder',
  category: 'Generators & IDs',
  description:
    'Inspect any UUID (v1 through v7), extracting version, variant, embedded timestamp (v1, v6, v7), clock sequence, and node/random bits.',
  keywords: ['Read a UUID (Version & Time)', 'uuid parser (v1–v7)', 'uuid', 'guid', 'v1', 'v4', 'v7', 'timestamp', 'parse', 'inspect', 'rfc9562'],
  kind: 'text',
  inputMode: 'line',
  inputLabel: 'UUID',
  outputLabel: 'Parsed UUID Details',
  inputPlaceholder: 'Paste a UUID, e.g. 018f423e-f36b-7b20-8a1c-4f2d1c9e8b7a',
  outputPlaceholder: 'Parsed UUID fields will appear here...',
  allowSwap: false,
  options: [
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'text',
      choices: [
        { value: 'text', label: 'Readable Summary' },
        { value: 'json', label: 'JSON' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const canonical = normalizeUuid(trimmed);
      const hex = canonical.replace(/-/g, '');
      const bytes = new Uint8Array(16);
      for (let i = 0; i < 16; i++) {
        bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      }

      const isNil = hex === '0'.repeat(32);
      const isMax = hex === 'f'.repeat(32);
      const version = (bytes[6] >> 4) & 0x0f;
      const variant = getVariantLabel(bytes[8]);

      const details: Record<string, string | number | boolean> = {
        canonical,
        urn: `urn:uuid:${canonical}`,
        version: isNil ? 'Nil UUID (0)' : isMax ? 'Max UUID (F)' : `v${version}`,
        variant,
      };

      if (isNil) {
        details.notes = 'All-zero Nil UUID (RFC 9562 §5.9)';
      } else if (isMax) {
        details.notes = 'All-one Max UUID (RFC 9562 §5.10)';
      } else if (version === 1) {
        const timeLow = BigInt(`0x${hex.slice(0, 8)}`);
        const timeMid = BigInt(`0x${hex.slice(8, 12)}`);
        const timeHigh = BigInt(`0x${hex.slice(12, 16)}`) & 0x0fffn;
        const ticks = (timeHigh << 48n) | (timeMid << 32n) | timeLow;
        const clockSeq = ((bytes[8] & 0x3f) << 8) | bytes[9];
        const nodeHex = hex.slice(20, 32);
        const isMulticast = (bytes[10] & 0x01) === 1;

        details.timestamp = gregorian100nsToIso(ticks);
        details.clockSequence = clockSeq;
        details.node = `${formatMac(nodeHex)} (${isMulticast ? 'random/multicast' : 'IEEE 802 MAC'})`;
      } else if (version === 6) {
        const timeHigh = BigInt(`0x${hex.slice(0, 8)}`);
        const timeMid = BigInt(`0x${hex.slice(8, 12)}`);
        const timeLow = BigInt(`0x${hex.slice(12, 16)}`) & 0x0fffn;
        const ticks = (timeHigh << 28n) | (timeMid << 12n) | timeLow;
        const clockSeq = ((bytes[8] & 0x3f) << 8) | bytes[9];
        const nodeHex = hex.slice(20, 32);

        details.timestamp = gregorian100nsToIso(ticks);
        details.clockSequence = clockSeq;
        details.node = formatMac(nodeHex);
      } else if (version === 7) {
        const unixMsBig = BigInt(`0x${hex.slice(0, 12)}`);
        const unixMs = Number(unixMsBig);
        const randA = ((bytes[6] & 0x0f) << 8) | bytes[7];
        const randBHex = (
          ((BigInt(bytes[8] & 0x3f) << 56n) |
            BigInt(`0x${hex.slice(18, 32)}`))
        )
          .toString(16)
          .padStart(16, '0');

        details.timestamp = new Date(unixMs).toISOString();
        details.unixEpochMs = unixMs;
        details.randA = `0x${randA.toString(16).padStart(3, '0')} (12 bits)`;
        details.randB = `0x${randBHex} (62 bits)`;
      } else if (version === 4) {
        details.randomBits = '122 random bits (6 fixed version/variant bits)';
        details.entropyHex = `${hex.slice(0, 12)}${hex.slice(13, 16)}${hex.slice(17)}`;
      } else if (version === 2) {
        details.notes = 'DCE Security UUID (POSIX UID/GID domain)';
      } else if (version === 3 || version === 5) {
        details.notes =
          version === 3
            ? 'Name-based UUID using MD5 hash'
            : 'Name-based UUID using SHA-1 hash';
      } else {
        details.notes = 'Non-standard or unknown UUID version';
      }

      const output =
        options.format === 'json'
          ? JSON.stringify(details, null, 2)
          : Object.entries(details)
              .map(([k, v]) => `${k}: ${String(v)}`)
              .join('\n');

      return {
        output,
        info: `${details.version} · ${variant}`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid UUID.';
      return {
        output: '',
        error: detail,
      };
    }
  },
};

export default uuidParserTool;
