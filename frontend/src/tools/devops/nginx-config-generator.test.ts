import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import nginxConfigGenerator from './nginx-config-generator';

describe('nginx-config-generator', () => {
  it('generates reverse proxy config with SSL redirect', async () => {
    const res = await nginxConfigGenerator.run('', getDefaultOptions(nginxConfigGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('return 301 https://$host$request_uri;');
    expect(res.output).toContain('proxy_pass http://127.0.0.1:3000;');
    expect(res.output).toContain('gzip on;');
  });

  it('returns an error when serverName is empty', async () => {
    const res = await nginxConfigGenerator.run('', {
      ...getDefaultOptions(nginxConfigGenerator),
      serverName: '   ',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
