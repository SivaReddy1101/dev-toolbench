import { describe, expect, it } from 'vitest';
import stringEscapeTool from './string-escape';

describe('string-escape', () => {
  it('escapes and unescapes JS strings', async () => {
    const escaped = await stringEscapeTool.run('hello "world"\nline2', {
      action: 'escape',
      language: 'js',
    });
    expect(escaped.error).toBeUndefined();
    expect(escaped.output).toBe('hello \\"world\\"\\nline2');

    const unescaped = await stringEscapeTool.run(escaped.output, {
      action: 'unescape',
      language: 'js',
    });
    expect(unescaped.output).toBe('hello "world"\nline2');
  });

  it('escapes regex metacharacters', async () => {
    const result = await stringEscapeTool.run('a.b+c?', {
      action: 'escape',
      language: 'regex',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a\\.b\\+c\\?');
  });

  it('handles empty input', async () => {
    const result = await stringEscapeTool.run('', {
      action: 'escape',
      language: 'python',
    });

    expect(result.output).toBe('');
  });
});
