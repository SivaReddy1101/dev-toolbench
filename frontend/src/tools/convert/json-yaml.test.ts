import { describe, it, expect } from 'vitest';
import tool from './json-yaml';
import { getDefaultOptions } from '../types';

describe('json-yaml', () => {
  it('converts JSON to YAML', () => {
    const res = tool.run('{"name":"Alice","roles":["admin","dev"]}', getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('name: Alice');
    expect(res.output).toContain('- admin');
  });

  it('converts YAML to JSON', () => {
    const res = tool.run('name: Alice\nroles:\n  - admin\n  - dev', {
      ...getDefaultOptions(tool),
      mode: 'yaml-to-json',
    });
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({ name: 'Alice', roles: ['admin', 'dev'] });
  });

  it('returns an error for invalid JSON or invalid YAML', () => {
    const badJson = tool.run('{invalid', getDefaultOptions(tool));
    expect(badJson.error).toBeDefined();

    const badYaml = tool.run('a: [unclosed', {
      ...getDefaultOptions(tool),
      mode: 'yaml-to-json',
    });
    expect(badYaml.error).toBeDefined();
  });
});
