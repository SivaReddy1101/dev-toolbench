import { describe, expect, it } from 'vitest';
import tool from './ipv6-tools';

describe('ipv6-tools', () => {
  it('expands and compresses an IPv6 address', async () => {
    const res = await tool.run('2001:0db8:0000:0000:0001::1', { mode: 'both' });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Expanded:   2001:0db8:0000:0000:0001:0000:0000:0001');
    expect(res.output).toContain('Compressed: 2001:db8::1:0:0:1');
  });

  it('supports IPv4-mapped IPv6 addresses', async () => {
    const res = await tool.run('::ffff:192.0.2.128', { mode: 'expand' });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('0000:0000:0000:0000:0000:ffff:c000:0280');
  });

  it('returns an error when "::" appears more than once', async () => {
    const res = await tool.run('2001::db8::1', { mode: 'both' });
    expect(res.output).toBe('');
    expect(res.error).toBeTruthy();
  });
});
