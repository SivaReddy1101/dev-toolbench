import { describe, it, expect } from 'vitest';
import tool from './yaml-toml';
import { getDefaultOptions } from '../types';

describe('yaml-toml', () => {
  it('converts YAML to TOML', () => {
    const res = tool.run('title: Demo\nserver:\n  port: 8080', getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('title = "Demo"');
    expect(res.output).toContain('[server]');
    expect(res.output).toContain('port = 8080');
  });

  it('converts TOML to YAML', () => {
    const res = tool.run('title = "Demo"\n[server]\nport = 8080', {
      ...getDefaultOptions(tool),
      mode: 'toml-to-yaml',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('title: Demo');
    expect(res.output).toContain('port: 8080');
  });

  it('returns an error for non-object YAML root or invalid TOML', () => {
    const arrayRoot = tool.run('- one\n- two', getDefaultOptions(tool));
    expect(arrayRoot.error).toBeDefined();

    const badToml = tool.run('key = [unclosed', {
      ...getDefaultOptions(tool),
      mode: 'toml-to-yaml',
    });
    expect(badToml.error).toBeDefined();
  });
});
