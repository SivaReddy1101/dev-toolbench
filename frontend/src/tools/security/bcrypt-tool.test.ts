import { describe, expect, it } from 'vitest';
import bcryptTool from './bcrypt-tool';

describe('bcrypt-tool', () => {
  it('hashes a password and verifies it successfully', async () => {
    const hashRes = await bcryptTool.run('my-secret-pw', {
      mode: 'hash',
      rounds: 4,
      hashToVerify: '',
    });

    expect(hashRes.error).toBeUndefined();
    expect(hashRes.output).toMatch(/^\$2[aby]\$04\$/);

    const verifyMatch = await bcryptTool.run('my-secret-pw', {
      mode: 'verify',
      rounds: 4,
      hashToVerify: hashRes.output,
    });

    expect(verifyMatch.error).toBeUndefined();
    expect(verifyMatch.output).toMatch(/^MATCH:/);

    const verifyMismatch = await bcryptTool.run('wrong-pw', {
      mode: 'verify',
      rounds: 4,
      hashToVerify: hashRes.output,
    });

    expect(verifyMismatch.error).toBeUndefined();
    expect(verifyMismatch.output).toMatch(/^NO MATCH:/);
  });

  it('returns an error for invalid rounds or invalid hash format', async () => {
    const badRounds = await bcryptTool.run('pw', {
      mode: 'hash',
      rounds: 20,
      hashToVerify: '',
    });
    expect(badRounds.output).toBe('');
    expect(badRounds.error).toMatch(/between 4 and 14/);

    const badHash = await bcryptTool.run('pw', {
      mode: 'verify',
      rounds: 10,
      hashToVerify: 'not-a-bcrypt-hash',
    });
    expect(badHash.output).toBe('');
    expect(badHash.error).toMatch(/Invalid bcrypt hash format/);
  });
});
