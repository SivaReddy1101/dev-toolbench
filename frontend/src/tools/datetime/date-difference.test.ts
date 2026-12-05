import { describe, expect, it } from 'vitest';
import dateDifferenceTool from './date-difference';

describe('date-difference', () => {
  it('calculates calendar breakdown and total units between two dates', async () => {
    const result = await dateDifferenceTool.run(
      '2024-01-01T00:00:00Z\n2025-03-04T05:06:07Z',
      {},
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toContain(
      '1 year, 2 months, 3 days, 5 hours, 6 minutes, 7 seconds',
    );
    expect(result.output).toContain('Total Days:');
  });

  it('returns an error when fewer than two dates are provided', async () => {
    const result = await dateDifferenceTool.run('2024-01-01', {});

    expect(result.output).toBe('');
    expect(result.error).toBe('Enter exactly two dates, one per line.');
  });

  it('returns an error when a date cannot be parsed', async () => {
    const result = await dateDifferenceTool.run('2024-01-01\nbad-date', {});

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse the second date/);
  });
});
