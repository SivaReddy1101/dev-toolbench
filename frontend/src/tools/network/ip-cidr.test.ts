import { describe, expect, it } from 'vitest';
import tool from './ip-cidr';

describe('ip-cidr', () => {
  it('calculates subnet details for 192.168.1.42/24', async () => {
    const res = await tool.run('192.168.1.42/24', {});
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Network Address:  192.168.1.0');
    expect(res.output).toContain('Broadcast:        192.168.1.255');
    expect(res.output).toContain('Netmask:          255.255.255.0 (/24)');
    expect(res.output).toContain('Wildcard Mask:    0.0.0.255');
    expect(res.output).toContain('First Usable:     192.168.1.1');
    expect(res.output).toContain('Last Usable:      192.168.1.254');
    expect(res.output).toContain('Usable Hosts:     254');
  });

  it('handles /32 single-host CIDR', async () => {
    const res = await tool.run('10.0.0.5/32', {});
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Usable Hosts:     1');
    expect(res.output).toContain('First Usable:     10.0.0.5');
  });

  it('returns an error for invalid CIDR prefix', async () => {
    const res = await tool.run('192.168.1.1/33', {});
    expect(res.output).toBe('');
    expect(res.error).toBeTruthy();
  });
});
