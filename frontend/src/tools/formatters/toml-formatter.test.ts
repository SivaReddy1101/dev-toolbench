import { describe, expect, it } from 'vitest';
import tomlFormatterTool from './toml-formatter';

describe('toml-formatter', () => {
  it('formats and validates valid TOML', async () => {
    const result = await tomlFormatterTool.run(
      'title="Example"\n[owner]\nname = "Alice"\nage=30',
      {},
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('title = "Example"');
    expect(result.output).toContain('[owner]');
    expect(result.output).toContain('name = "Alice"');
  });

  it('returns an error on invalid TOML', async () => {
    const result = await tomlFormatterTool.run('[invalid\nkey = ', {});

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse TOML:/);
  });
});
