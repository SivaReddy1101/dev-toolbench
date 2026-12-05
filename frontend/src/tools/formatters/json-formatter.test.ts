import { describe, expect, it } from 'vitest';
import jsonFormatterTool from './json-formatter';

describe('json-formatter', () => {
  it('formats and sorts keys', async () => {
    const result = await jsonFormatterTool.run('{"b":1,"a":{"d":2,"c":3}}', {
      mode: 'format',
      indent: '2',
      sortKeys: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      '{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}',
    );
  });

  it('minifies JSON', async () => {
    const result = await jsonFormatterTool.run('{\n  "a": 1,\n  "b": [2, 3]\n}', {
      mode: 'minify',
      indent: '2',
      sortKeys: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('{"a":1,"b":[2,3]}');
  });

  it('returns a plain-language error on invalid JSON', async () => {
    const result = await jsonFormatterTool.run('{bad json}', {
      mode: 'format',
      indent: '2',
      sortKeys: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON:/);
  });
});
