import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import dockerfileGenerator from './dockerfile-generator';

describe('dockerfile-generator', () => {
  it('generates a multi-stage Node Dockerfile by default', async () => {
    const res = await dockerfileGenerator.run('', getDefaultOptions(dockerfileGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('FROM node:22-alpine AS builder');
    expect(res.output).toContain('FROM node:22-alpine AS runner');
    expect(res.output).toContain('USER appuser');
    expect(res.output).toContain('EXPOSE 3000');
  });

  it('returns an error when port is out of range', async () => {
    const res = await dockerfileGenerator.run('', {
      ...getDefaultOptions(dockerfileGenerator),
      port: 70000,
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
