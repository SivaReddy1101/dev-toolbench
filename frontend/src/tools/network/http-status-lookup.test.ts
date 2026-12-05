import { describe, expect, it } from 'vitest';
import tool from './http-status-lookup';

describe('http-status-lookup', () => {
  it('filters status codes by code and group', async () => {
    const res = await tool.run('', { query: '429', group: '4xx' });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Too Many Requests');
    expect(res.info).toBe('1 status');
  });

  it('returns 0 matches for unknown status code', async () => {
    const res = await tool.run('', { query: '999', group: 'all' });
    expect(res.error).toBeUndefined();
    expect(res.info).toBe('0 matches');
  });
});
