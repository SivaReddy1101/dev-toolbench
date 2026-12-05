import { describe, expect, it } from 'vitest';
import uuidParserTool from './uuid-parser';

describe('uuid-parser', () => {
  it('parses a UUIDv7 and extracts Unix epoch timestamp and random bits', async () => {
    // 0x018f31f70c00 => 1714530225152 ms => 2024-05-01T02:23:45.152Z
    const res = await uuidParserTool.run('018f31f7-0c00-7abc-8123-456789abcdef', {
      format: 'json',
    });

    expect(res.error).toBeUndefined();
    const parsed = JSON.parse(res.output);
    expect(parsed.version).toBe('v7');
    expect(parsed.variant).toContain('RFC 4122');
    expect(parsed.timestamp).toBe('2024-05-01T02:23:45.152Z');
    expect(parsed.unixEpochMs).toBe(1714530225152);
    expect(parsed.randA).toContain('0xabc');
  });

  it('parses a UUIDv1 and extracts Gregorian timestamp and node MAC', async () => {
    // Classic RFC 4122 example v1 UUID: 6ba7b810-9dad-11d1-80b4-00c04fd430c8
    const res = await uuidParserTool.run('6ba7b810-9dad-11d1-80b4-00c04fd430c8', {
      format: 'text',
    });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('version: v1');
    expect(res.output).toContain('timestamp: ');
    expect(res.output).toContain('node: 00:c0:4f:d4:30:c8');
  });

  it('returns an error on invalid UUID input', async () => {
    const res = await uuidParserTool.run('not-a-uuid', { format: 'text' });

    expect(res.output).toBe('');
    expect(res.error).toMatch(/Invalid UUID/);
  });
});
