import { describe, it, expect } from 'vitest';
import tool from './properties-json';
import { getDefaultOptions } from '../types';

describe('properties-json', () => {
  it('converts Java .properties with comments, continuations, and escapes to JSON', () => {
    const input = [
      '# App config',
      '! Another comment',
      'server.port=8080',
      'app.title : Demo App',
      'multi.line = hello \\',
      '  world',
      'unicode.check = \\u0041',
    ].join('\n');

    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({
      'server.port': '8080',
      'app.title': 'Demo App',
      'multi.line': 'hello world',
      'unicode.check': 'A',
    });
  });

  it('converts nested JSON object to flattened .properties', () => {
    const input = JSON.stringify({ server: { port: 8080 }, name: 'demo' });
    const res = tool.run(input, {
      ...getDefaultOptions(tool),
      mode: 'json-to-properties',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('server.port=8080\nname=demo');
  });

  it('returns an error for invalid JSON', () => {
    const res = tool.run('{invalid', {
      ...getDefaultOptions(tool),
      mode: 'json-to-properties',
    });
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
