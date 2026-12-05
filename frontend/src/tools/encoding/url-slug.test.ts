import { describe, expect, it } from 'vitest';
import urlSlugTool from './url-slug';

describe('url-slug', () => {
  it('converts accented titles into clean hyphenated slugs', async () => {
    const result = await urlSlugTool.run('  Café & Crème Brûlée: A Guide!  ', {
      separator: '-',
      lowercase: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('cafe-creme-brulee-a-guide');
  });

  it('supports underscore separator and preserving case', async () => {
    const result = await urlSlugTool.run('Hello World 2026', {
      separator: '_',
      lowercase: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Hello_World_2026');
  });

  it('returns empty string for empty or punctuation-only input', async () => {
    const empty = await urlSlugTool.run('', { separator: '-', lowercase: true });
    expect(empty.output).toBe('');

    const punct = await urlSlugTool.run('!!!---???', { separator: '-', lowercase: true });
    expect(punct.output).toBe('');
  });
});
