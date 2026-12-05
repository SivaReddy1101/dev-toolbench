import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import githubActionsGenerator from './github-actions-generator';

describe('github-actions-generator', () => {
  it('generates Node.js GitHub Actions CI workflow YAML', async () => {
    const res = await githubActionsGenerator.run('', getDefaultOptions(githubActionsGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('actions/checkout@v4');
    expect(res.output).toContain('actions/setup-node@v4');
    expect(res.output).toContain('npm test');
  });

  it('returns an error when branch is empty', async () => {
    const res = await githubActionsGenerator.run('', {
      ...getDefaultOptions(githubActionsGenerator),
      branch: '  ',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
