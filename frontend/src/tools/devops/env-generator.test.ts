import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import envGenerator from './env-generator';

describe('env-generator', () => {
  it('generates .env and redacted .env.example from KEY=VALUE pairs', async () => {
    const input = 'PORT=8080\nJWT_SECRET=mysecret\nAPP_NAME=Toolbench';
    const res = await envGenerator.run(input, getDefaultOptions(envGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('JWT_SECRET=mysecret');
    expect(res.output).toContain('JWT_SECRET=your_jwt_secret_here');
    expect(res.output).toContain('PORT=8080');
  });

  it('returns an error on invalid lines or empty input', async () => {
    const emptyRes = await envGenerator.run('', getDefaultOptions(envGenerator));
    expect(emptyRes.error).toBeTruthy();

    const badRes = await envGenerator.run('INVALID_LINE_WITHOUT_EQUALS', getDefaultOptions(envGenerator));
    expect(badRes.error).toBeTruthy();
    expect(badRes.output).toBe('');
  });
});
