import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../tools/types';
import cronTool from './cron-explain';

describe('cron-tool', () => {
  it('parses a valid cron expression and outputs human-readable schedule + 10 runs', async () => {
    const res = await cronTool.run('0 9 * * 1-5', getDefaultOptions(cronTool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Schedule:');
    expect(res.output).toContain('Next 10 runs');
    expect(res.output).toContain('Monday through Friday');
    expect(res.output).toContain('1. ');
    expect(res.output).toContain('10. ');
  });

  it('returns an error on empty or invalid cron expressions', async () => {
    const emptyRes = await cronTool.run('   ', getDefaultOptions(cronTool));
    expect(emptyRes.error).toBeTruthy();
    expect(emptyRes.output).toBe('');

    const invalidRes = await cronTool.run('not a cron', getDefaultOptions(cronTool));
    expect(invalidRes.error).toBeTruthy();
    expect(invalidRes.output).toBe('');
  });

  it('handles ?, L, # and 6-field expressions and macros', async () => {
    const opts = getDefaultOptions(cronTool);
    const q = await cronTool.run('0 0 12 ? * MON-FRI', opts);
    expect(q.error).toBeUndefined();
    expect(q.output).toContain('any day (no specific value)');
    const last = await cronTool.run('0 18 L * *', opts);
    expect(last.output).toContain('the last day of the month');
    const nth = await cronTool.run('0 10 * * 5#3', opts);
    expect(nth.output).toContain('the third Friday of the month');
    const macro = await cronTool.run('@daily', opts);
    expect(macro.output).toContain('short for "0 0 * * *"');
  });

  it('explains the wrong field count', async () => {
    const res = await cronTool.run('* * *', getDefaultOptions(cronTool));
    expect(res.error).toContain('has 3');
  });

  it('handles @reboot and shows the field map', async () => {
    const res = await cronTool.run('@reboot', getDefaultOptions(cronTool));
    expect(res.output).toContain('starts');
    expect(res.output).toContain('minute (0 - 59)');
  });

  it('treats weekday 2 as Monday when days start at 1 (Quartz)', async () => {
    const res = await cronTool.run('0 9 * * 2', { ...getDefaultOptions(cronTool), dowZero: false, count: 3 });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Mon');
    expect(res.output).not.toContain('Tue,');
  });

  it('verbose mode spells out every part', async () => {
    const res = await cronTool.run('40 * * * *', { ...getDefaultOptions(cronTool), verbose: true });
    expect(res.info).toContain('every hour');
  });
});
