import { describe, expect, it } from 'vitest';
import tool from './port-reference';

describe('port-reference', () => {
  it('filters ports by service name or port number', async () => {
    const res = await tool.run('', { query: '5432', protocol: 'all' });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('PostgreSQL');
    expect(res.info).toBe('1 port');
  });

  it('returns 0 matches when no port matches the filter', async () => {
    const res = await tool.run('', { query: '99999', protocol: 'TCP' });
    expect(res.error).toBeUndefined();
    expect(res.info).toBe('0 matches');
  });
});
