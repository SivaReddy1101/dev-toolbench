import { describe, expect, it } from 'vitest';
import textCleanerTool from './text-cleaner';

describe('text-cleaner', () => {
  it('trims lines, collapses spaces, and collapses extra line breaks', async () => {
    const input = '  hello    world  \n\n\n\n   foo   bar   ';
    const result = await textCleanerTool.run(input, {
      trimLines: true,
      collapseSpaces: true,
      removeEmptyLines: false,
      removeExtraBreaks: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('hello world\n\nfoo bar');
  });

  it('removes all empty lines when enabled', async () => {
    const result = await textCleanerTool.run('a\n\n\nb', {
      trimLines: true,
      collapseSpaces: true,
      removeEmptyLines: true,
      removeExtraBreaks: true,
    });

    expect(result.output).toBe('a\nb');
  });

  it('handles empty input', async () => {
    const result = await textCleanerTool.run('', {
      trimLines: true,
      collapseSpaces: true,
      removeEmptyLines: false,
      removeExtraBreaks: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
