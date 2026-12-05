import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import gitignoreGenerator from './gitignore-generator';

describe('gitignore-generator', () => {
  it('generates .gitignore for Python with OS and IDE rules', async () => {
    const res = await gitignoreGenerator.run('*.sqlite3', {
      ...getDefaultOptions(gitignoreGenerator),
      stack: 'python',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('__pycache__/');
    expect(res.output).toContain('.DS_Store');
    expect(res.output).toContain('.idea/');
    expect(res.output).toContain('*.sqlite3');
  });

  it('returns an error for an unknown stack', async () => {
    const res = await gitignoreGenerator.run('', {
      ...getDefaultOptions(gitignoreGenerator),
      stack: 'unknown-lang',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
