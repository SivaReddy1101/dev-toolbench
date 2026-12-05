import { describe, expect, it } from 'vitest';
import unixTimestampTool from './unix-timestamp';

describe('unix-timestamp', () => {
  it('converts Unix seconds to ISO and UTC date strings', async () => {
    const result = await unixTimestampTool.run('1700000000', { unit: 'auto' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Unix Seconds:      1700000000');
    expect(result.output).toContain('Unix Milliseconds: 1700000000000');
    expect(result.output).toContain('ISO 8601:          2023-11-14T22:13:20.000Z');
  });

  it('shows current timestamp when input is empty', async () => {
    const result = await unixTimestampTool.run('', { unit: 'auto' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Unix Seconds:');
    expect(result.output).toContain('ISO 8601:');
    expect(result.info).toBe('Current timestamp');
  });

  it('returns an error on invalid date input', async () => {
    const result = await unixTimestampTool.run('not-a-date', { unit: 'auto' });

    expect(result.output).toBe('');
    expect(result.error).toBe('Could not parse input as a Unix timestamp or date string.');
  });
});
