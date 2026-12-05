import type { TextToolDefinition, ToolOptionValues } from '../types';

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function formatUuidBytes(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function generateUuidV4(): string {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx
  return formatUuidBytes(bytes);
}

export function generateUuidV7(nowMs: number = Date.now()): string {
  const bytes = randomBytes(16);
  const ts = BigInt(nowMs);
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx
  return formatUuidBytes(bytes);
}

const uuidTool: TextToolDefinition = {
  id: 'uuid-generator',
  name: 'UUID / GUID Generator',
  category: 'Generators & IDs',
  description: 'Generate random UUID v4 or time-ordered UUID v7 identifiers.',
  keywords: ['uuid', 'guid', 'v4', 'v7', 'id', 'identifier', 'random'],
  kind: 'text',
  resultView: { kind: 'list' },
  random: true,
  generatorMode: true,
  outputLabel: 'Generated UUIDs',
  options: [
    {
      id: 'version',
      label: 'Version',
      type: 'select',
      defaultValue: 'v4',
      choices: [
        { value: 'v4', label: 'UUID v4 (Random)' },
        { value: 'v7', label: 'UUID v7 (Time-ordered)' },
      ],
    },
    {
      id: 'count',
      label: 'Count',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
    },
    {
      id: 'uppercase',
      label: 'Uppercase',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'hyphens',
      label: 'Include hyphens',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    const rawCount = Number(options.count ?? 5);
    if (!Number.isInteger(rawCount) || rawCount < 1 || rawCount > 100) {
      return {
        output: '',
        error: 'Count must be a whole number between 1 and 100.',
      };
    }

    const version = options.version === 'v7' ? 'v7' : 'v4';
    const uppercase = Boolean(options.uppercase);
    const hyphens = options.hyphens !== false;

    const results: string[] = [];
    for (let i = 0; i < rawCount; i++) {
      let id = version === 'v7' ? generateUuidV7() : generateUuidV4();
      if (!hyphens) id = id.replace(/-/g, '');
      if (uppercase) id = id.toUpperCase();
      results.push(id);
    }

    return {
      output: results.join('\n'),
      info: `${rawCount} UUID ${version}`,
    };
  },
};

export default uuidTool;
