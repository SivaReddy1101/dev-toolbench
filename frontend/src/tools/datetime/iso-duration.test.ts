import { describe, expect, it } from 'vitest';
import isoDurationTool from './iso-duration';

describe('iso-duration', () => {
  it('parses an ISO 8601 duration into human-readable breakdown and seconds', async () => {
    const result = await isoDurationTool.run('P1Y2M3DT4H5M6S', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain(
      '1 year, 2 months, 3 days, 4 hours, 5 minutes, 6 seconds',
    );
    expect(result.output).toContain('Approx. Total Seconds');
  });

  it('parses exact time-only durations', async () => {
    const result = await isoDurationTool.run('PT1H30M', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('1 hour, 30 minutes');
    expect(result.output).toContain('Total Seconds: 5400');
  });

  it('returns an error on invalid duration string', async () => {
    const result = await isoDurationTool.run('P', {});

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'ISO 8601 duration must contain at least one time or date component.',
    );
  });
});
