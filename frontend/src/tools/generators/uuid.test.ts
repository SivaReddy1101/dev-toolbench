import { describe, expect, it } from 'vitest';
import uuidTool, { generateUuidV4, generateUuidV7 } from './uuid';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uuid-generator', () => {
  it('generates valid v4 and v7 UUIDs', () => {
    expect(generateUuidV4()).toMatch(UUID_V4_RE);
    expect(generateUuidV7()).toMatch(UUID_V7_RE);
  });

  it('generates requested count with uppercase and no-hyphens options', async () => {
    const result = await uuidTool.run('', {
      version: 'v4',
      count: 3,
      uppercase: true,
      hyphens: false,
    });

    expect(result.error).toBeUndefined();
    const lines = result.output.split('\n');
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toMatch(/^[0-9A-F]{32}$/);
    }
  });

  it('returns an error when count is out of range', async () => {
    const result = await uuidTool.run('', {
      version: 'v4',
      count: 0,
      uppercase: false,
      hyphens: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Count must be a whole number between 1 and 100.');
  });
});
