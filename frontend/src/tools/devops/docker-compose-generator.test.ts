import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import dockerComposeGenerator from './docker-compose-generator';

describe('docker-compose-generator', () => {
  it('generates compose.yml with web, postgres, redis, and nginx presets', async () => {
    const res = await dockerComposeGenerator.run('', {
      ...getDefaultOptions(dockerComposeGenerator),
      includePostgres: true,
      includeRedis: true,
      includeNginx: true,
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('services:');
    expect(res.output).toContain('postgres:');
    expect(res.output).toContain('redis:');
    expect(res.output).toContain('nginx:');
    expect(res.output).toContain('volumes:');
  });

  it('returns an error when appPort is invalid', async () => {
    const res = await dockerComposeGenerator.run('', {
      ...getDefaultOptions(dockerComposeGenerator),
      appPort: 0,
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
