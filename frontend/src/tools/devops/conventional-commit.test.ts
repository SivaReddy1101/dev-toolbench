import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import conventionalCommit from './conventional-commit';

describe('conventional-commit', () => {
  it('builds a Conventional Commit message with scope and breaking change', async () => {
    const res = await conventionalCommit.run('Refactored token rotation.', {
      ...getDefaultOptions(conventionalCommit),
      type: 'feat',
      scope: 'auth',
      subject: 'rotate refresh tokens',
      breaking: true,
      breakingNote: 'Old refresh tokens are invalidated after single use.',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('feat(auth)!: rotate refresh tokens');
    expect(res.output).toContain('Refactored token rotation.');
    expect(res.output).toContain('BREAKING CHANGE: Old refresh tokens are invalidated after single use.');
  });

  it('returns an error when subject is empty', async () => {
    const res = await conventionalCommit.run('', {
      ...getDefaultOptions(conventionalCommit),
      subject: '   ',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
