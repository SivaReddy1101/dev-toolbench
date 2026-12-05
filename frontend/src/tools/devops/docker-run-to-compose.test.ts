import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import dockerRunToCompose from './docker-run-to-compose';

describe('docker-run-to-compose', () => {
  it('converts a docker run command into compose.yml YAML', async () => {
    const cmd = 'docker run -d --name my-redis -p 6379:6379 -v redis_data:/data -e ALLOW_EMPTY=yes --restart unless-stopped redis:7-alpine';
    const res = await dockerRunToCompose.run(cmd, getDefaultOptions(dockerRunToCompose));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('services:');
    expect(res.output).toContain('my-redis:');
    expect(res.output).toContain('image: redis:7-alpine');
    expect(res.output).toContain('6379:6379');
    expect(res.output).toContain('redis_data:');
  });

  it('returns an error when command is missing image or not a docker run command', async () => {
    const res1 = await dockerRunToCompose.run('npm install', getDefaultOptions(dockerRunToCompose));
    expect(res1.error).toBeTruthy();

    const res2 = await dockerRunToCompose.run('docker run -d -p 80:80', getDefaultOptions(dockerRunToCompose));
    expect(res2.error).toBeTruthy();
    expect(res2.output).toBe('');
  });
});
