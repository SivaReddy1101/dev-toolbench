import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import semverChecker from './semver-checker';

describe('semver-checker', () => {
  it('validates, checks range, bumps, and compares a SemVer version', async () => {
    const res = await semverChecker.run('1.4.2', getDefaultOptions(semverChecker));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Valid:      1.4.2');
    expect(res.output).toContain('Next minor: 1.5.0');
    expect(res.output).toContain('Satisfies "^1.2.0": YES');
    expect(res.output).toContain('1.4.2 > 1.2.0');
  });

  it('returns an error for invalid SemVer strings', async () => {
    const res = await semverChecker.run('not-a-version', getDefaultOptions(semverChecker));
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
