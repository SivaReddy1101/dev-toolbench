import { describe, it, expect } from 'vitest';
import tool from './url-parser';
import { getDefaultOptions } from '../types';

describe('url-parser', () => {
  it('parses a full URL into components and query params JSON', () => {
    const input = 'https://example.com:8443/v1/items?page=2&tag=ts&tag=vitest#results';
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    const parsed = JSON.parse(res.output);
    expect(parsed.protocol).toBe('https:');
    expect(parsed.host).toBe('example.com:8443');
    expect(parsed.hostname).toBe('example.com');
    expect(parsed.port).toBe('8443');
    expect(parsed.pathname).toBe('/v1/items');
    expect(parsed.hash).toBe('#results');
    expect(parsed.queryParams).toEqual({
      page: '2',
      tag: ['ts', 'vitest'],
    });
  });

  it('returns an error for an invalid URL', () => {
    const res = tool.run('not a valid url', getDefaultOptions(tool));
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
