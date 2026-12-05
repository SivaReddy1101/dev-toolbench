import { describe, it, expect } from 'vitest';
import tool from './toml-json';
import { getDefaultOptions } from '../types';

describe('toml-json', () => {
  it('converts TOML to JSON', () => {
    const res = tool.run('name = "app"\n[db]\nport = 5432', getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({ name: 'app', db: { port: 5432 } });
  });

  it('converts JSON to TOML', () => {
    const res = tool.run('{"name":"app","db":{"port":5432}}', {
      ...getDefaultOptions(tool),
      mode: 'json-to-toml',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('name = "app"');
    expect(res.output).toContain('[db]');
    expect(res.output).toContain('port = 5432');
  });

  it('returns an error for invalid TOML or non-object JSON', () => {
    const badToml = tool.run('[unclosed', getDefaultOptions(tool));
    expect(badToml.error).toBeDefined();

    const arrayJson = tool.run('[1, 2, 3]', {
      ...getDefaultOptions(tool),
      mode: 'json-to-toml',
    });
    expect(arrayJson.error).toBeDefined();
  });
});
