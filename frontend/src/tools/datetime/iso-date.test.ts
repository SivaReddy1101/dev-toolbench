import { describe, expect, it } from 'vitest';
import isoDateTool from './iso-date';

describe('iso-date', () => {
  it('formats a valid date string into ISO 8601, RFC 2822, UTC, and Unix timestamps', async () => {
    const result = await isoDateTool.run('2025-01-15T12:30:45Z', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('ISO 8601:          2025-01-15T12:30:45.000Z');
    expect(result.output).toContain('RFC 2822:          Wed, 15 Jan 2025 12:30:45 +0000');
    expect(result.output).toContain('Unix Seconds:      1736944245');
    expect(result.output).toContain('Unix Milliseconds: 1736944245000');
  });

  it('returns an error on invalid date string', async () => {
    const result = await isoDateTool.run('not a valid date', {});

    expect(result.output).toBe('');
    expect(result.error).toBe('Could not parse date string.');
  });
});
