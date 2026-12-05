import { describe, it, expect } from 'vitest';
import tool from './query-string-parser';
import { getDefaultOptions } from '../types';

describe('query-string-parser', () => {
  it('converts a query string to JSON with repeated keys as arrays', () => {
    const res = tool.run('?q=hello+world&tag=a&tag=b&page=1', getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({
      q: 'hello world',
      tag: ['a', 'b'],
      page: '1',
    });
  });

  it('converts a JSON object to a query string', () => {
    const input = JSON.stringify({ q: 'dev tools', tag: ['a', 'b'], page: 2 });
    const res = tool.run(input, {
      ...getDefaultOptions(tool),
      mode: 'json-to-qs',
      includeQuestionMark: true,
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('?q=dev+tools&tag=a&tag=b&page=2');
  });

  it('returns an error for invalid JSON or non-object JSON', () => {
    const badJson = tool.run('{invalid', {
      ...getDefaultOptions(tool),
      mode: 'json-to-qs',
    });
    expect(badJson.error).toBeDefined();

    const arrayJson = tool.run('[1, 2]', {
      ...getDefaultOptions(tool),
      mode: 'json-to-qs',
    });
    expect(arrayJson.error).toBeDefined();
  });
});
