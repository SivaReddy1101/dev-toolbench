import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import sshConfigGenerator from './ssh-config-generator';

describe('ssh-config-generator', () => {
  it('generates a valid ~/.ssh/config host entry', async () => {
    const res = await sshConfigGenerator.run('', {
      ...getDefaultOptions(sshConfigGenerator),
      port: 2222,
      proxyJump: 'bastion',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Host prod-web');
    expect(res.output).toContain('HostName 203.0.113.10');
    expect(res.output).toContain('Port 2222');
    expect(res.output).toContain('ProxyJump bastion');
  });

  it('returns an error when alias or hostName is missing', async () => {
    const res = await sshConfigGenerator.run('', {
      ...getDefaultOptions(sshConfigGenerator),
      hostName: '',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
