import { describe, expect, it } from 'vitest';
import jsonMergeTool from './json-merge';

describe('json-merge', () => {
  it('deep-merges two JSON objects separated by ---', async () => {
    const input = `
{
  "name": "app",
  "config": { "port": 3000, "debug": false },
  "tags": ["a"]
}
---
{
  "version": "1.0.0",
  "config": { "debug": true, "host": "localhost" },
  "tags": ["a", "b"]
}
`;
    const result = await jsonMergeTool.run(input, {
      arrayStrategy: 'unique',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    const parsed = JSON.parse(result.output);
    expect(parsed).toEqual({
      name: 'app',
      version: '1.0.0',
      config: { port: 3000, debug: true, host: 'localhost' },
      tags: ['a', 'b'],
    });
  });

  it('deep-merges a JSON array of objects', async () => {
    const input = JSON.stringify([
      { a: 1, nested: { x: 1 } },
      { b: 2, nested: { y: 2 } },
    ]);
    const result = await jsonMergeTool.run(input, {
      arrayStrategy: 'replace',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(JSON.parse(result.output)).toEqual({
      a: 1,
      b: 2,
      nested: { x: 1, y: 2 },
    });
  });

  it('returns an error on invalid JSON', async () => {
    const result = await jsonMergeTool.run('{bad}\n---\n{"a":1}', {
      arrayStrategy: 'replace',
      indent: '2',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/Document #1 is invalid JSON/);
  });
});
