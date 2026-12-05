import { describe, expect, it } from 'vitest';
import regexLibraryTool, { REGEX_LIBRARY_ENTRIES } from './regex-library';

describe('regex-library', () => {
  it('returns all verified patterns and each compiles and matches its example', async () => {
    const result = await regexLibraryTool.run('', {
      category: 'all',
      search: '',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('[Email Address]');
    expect(result.output).toContain('[UUID (v1–v5 / v7)]');

    for (const entry of REGEX_LIBRARY_ENTRIES) {
      const re = new RegExp(entry.pattern, entry.flags);
      expect(re.test(entry.example)).toBe(true);
    }
  });

  it('filters patterns by category and search query', async () => {
    const result = await regexLibraryTool.run('', {
      category: 'network',
      search: 'ipv4',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('[IPv4 Address]');
    expect(result.output).not.toContain('[Email Address]');
    expect(result.info).toBe('1 pattern');
  });

  it('handles unmatched search queries gracefully', async () => {
    const result = await regexLibraryTool.run('', {
      category: 'all',
      search: 'nonexistent-pattern-xyz',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('No regex patterns matched your filter.');
  });
});
