import { describe, expect, it } from 'vitest';
import removeDuplicateLinesTool from './remove-duplicate-lines';

describe('remove-duplicate-lines', () => {
  it('removes duplicate lines respecting caseSensitive and trimLines', async () => {
    const input = 'apple\n  Apple  \nbanana\napple\nbanana';
    const result = await removeDuplicateLinesTool.run(input, {
      caseSensitive: false,
      trimLines: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('apple\nbanana');
    expect(result.info).toContain('3 removed');
  });

  it('preserves case-distinct lines when caseSensitive is true', async () => {
    const result = await removeDuplicateLinesTool.run('Apple\napple\nApple', {
      caseSensitive: true,
      trimLines: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Apple\napple');
  });

  it('handles empty input', async () => {
    const result = await removeDuplicateLinesTool.run('', {
      caseSensitive: true,
      trimLines: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });

  it('can keep only unique lines or only duplicated lines', async () => {
    const input = 'a\nb\na\nc\nb';
    const unique = await removeDuplicateLinesTool.run(input, { mode: 'unique-only', caseSensitive: true });
    expect(unique.output).toBe('c');
    const dups = await removeDuplicateLinesTool.run(input, { mode: 'duplicates-only', caseSensitive: true });
    expect(dups.output).toBe('a\nb');
    const last = await removeDuplicateLinesTool.run(input, { mode: 'keep-last', caseSensitive: true });
    expect(last.output).toBe('a\nc\nb');
  });
});
