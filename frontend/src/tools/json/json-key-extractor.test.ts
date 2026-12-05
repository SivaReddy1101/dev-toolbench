import { describe, expect, it } from 'vitest';
import jsonKeyExtractorTool from './json-key-extractor';

describe('json-key-extractor', () => {
  const sample = JSON.stringify({
    user: { name: 'Alice', email: 'a@example.com' },
    items: [{ id: 1, name: 'Pen' }],
  });

  it('extracts unique dot-paths', async () => {
    const result = await jsonKeyExtractorTool.run(sample, {
      mode: 'paths',
      sort: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output.split('\n')).toEqual([
      'items',
      'items[].id',
      'items[].name',
      'user',
      'user.email',
      'user.name',
    ]);
  });

  it('extracts unique key names', async () => {
    const result = await jsonKeyExtractorTool.run(sample, {
      mode: 'keys',
      sort: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output.split('\n')).toEqual([
      'email',
      'id',
      'items',
      'name',
      'user',
    ]);
  });

  it('returns an error on invalid JSON', async () => {
    const result = await jsonKeyExtractorTool.run('{bad}', {
      mode: 'paths',
      sort: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON:/);
  });
});
