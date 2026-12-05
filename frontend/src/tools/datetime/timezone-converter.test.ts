import { describe, expect, it } from 'vitest';
import timezoneConverterTool from './timezone-converter';

describe('timezone-converter', () => {
  it('converts an ISO UTC timestamp across major timezones', async () => {
    const result = await timezoneConverterTool.run('2025-01-15T12:00:00Z', {
      targetZone: 'all',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('UTC');
    expect(result.output).toContain('Asia/Kolkata');
    expect(result.output).toContain('17:30:00');
    expect(result.output).toContain('Asia/Tokyo');
    expect(result.output).toContain('21:00:00');
  });

  it('filters to a single timezone when selected', async () => {
    const result = await timezoneConverterTool.run('2025-01-15T12:00:00Z', {
      targetZone: 'UTC',
    });

    expect(result.error).toBeUndefined();
    expect(result.output.split('\n')).toHaveLength(1);
    expect(result.output).toContain('2025-01-15');
  });

  it('returns an error on invalid date input', async () => {
    const result = await timezoneConverterTool.run('invalid-date-value', {
      targetZone: 'all',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse date\/time string/);
  });
});
