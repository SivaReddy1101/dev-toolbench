import { describe, expect, it } from 'vitest';
import tool from './ip-validator';

describe('ip-validator', () => {
  it('validates and classifies private RFC1918, loopback, link-local, and public IPs', async () => {
    const input = ['192.168.1.1', '127.0.0.1', '169.254.10.5', '8.8.8.8', '::1', 'fe80::1'].join('\n');
    const res = await tool.run(input, {});
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Private (RFC 1918)');
    expect(res.output).toContain('Loopback');
    expect(res.output).toContain('Link-Local');
    expect(res.output).toContain('Public (Globally Routable)');
    expect(res.info).toBe('6 valid, 0 invalid');
  });

  it('returns an error for a single invalid IP address', async () => {
    const res = await tool.run('999.999.1.1', {});
    expect(res.output).toBe('');
    expect(res.error).toBeTruthy();
  });
});
