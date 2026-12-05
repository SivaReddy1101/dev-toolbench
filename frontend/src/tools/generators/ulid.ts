import type { TextToolDefinition, ToolOptionValues } from '../types';

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function encodeTime(nowMs: number): string {
  let time = nowMs;
  const chars = new Array<string>(10);
  for (let i = 9; i >= 0; i--) {
    const mod = time % 32;
    chars[i] = CROCKFORD_ALPHABET[mod];
    time = Math.floor(time / 32);
  }
  return chars.join('');
}

function random80Bits(): Uint8Array {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return bytes;
}

function increment80Bits(bytes: Uint8Array): boolean {
  for (let i = bytes.length - 1; i >= 0; i--) {
    if (bytes[i] < 255) {
      bytes[i] += 1;
      return true;
    }
    bytes[i] = 0;
  }
  return false;
}

function encodeRandom80Bits(bytes: Uint8Array): string {
  // 80 bits = 16 * 5-bit Base32 characters
  let value = 0n;
  for (const byte of bytes) {
    value = (value << 8n) | BigInt(byte);
  }
  const chars = new Array<string>(16);
  for (let i = 15; i >= 0; i--) {
    chars[i] = CROCKFORD_ALPHABET[Number(value & 31n)];
    value >>= 5n;
  }
  return chars.join('');
}

export function generateMonotonicUlids(count: number, nowMs: number = Date.now()): string[] {
  const results: string[] = [];
  let lastTime = nowMs;
  let lastRandom = random80Bits();

  for (let i = 0; i < count; i++) {
    if (i > 0) {
      const ok = increment80Bits(lastRandom);
      if (!ok) {
        lastTime += 1;
        lastRandom = random80Bits();
      }
    }
    results.push(encodeTime(lastTime) + encodeRandom80Bits(lastRandom));
  }

  return results;
}

const ulidTool: TextToolDefinition = {
  id: 'ulid-generator',
  name: 'ULID Generator',
  category: 'Generators & IDs',
  description: 'Generate lexicographically sortable Crockford Base32 ULIDs.',
  keywords: ['ULID Generator (sortable IDs)', 'ulid generator', 'ulid', 'id', 'identifier', 'monotonic', 'base32', 'crockford', 'sortable'],
  kind: 'text',
  resultView: { kind: 'list' },
  random: true,
  generatorMode: true,
  outputLabel: 'Generated ULIDs',
  options: [
    {
      id: 'count',
      label: 'Count',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
    },
    {
      id: 'lowercase',
      label: 'Lowercase',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    try {
      const count = Number(options.count ?? 5);
      if (!Number.isInteger(count) || count < 1 || count > 100) {
        return {
          output: '',
          error: 'Count must be a whole number between 1 and 100.',
        };
      }

      const lowercase = Boolean(options.lowercase);
      const ulids = generateMonotonicUlids(count).map((id) =>
        lowercase ? id.toLowerCase() : id,
      );

      return {
        output: ulids.join('\n'),
        info: `${count} monotonic ULID${count === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate ULIDs.',
      };
    }
  },
};

export default ulidTool;
