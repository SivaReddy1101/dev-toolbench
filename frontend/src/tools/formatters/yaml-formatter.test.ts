import { describe, expect, it } from 'vitest';
import yamlFormatterTool from './yaml-formatter';

describe('yaml-formatter', () => {
  it('formats and sorts YAML keys', async () => {
    const result = await yamlFormatterTool.run('z: 1\na:\n  d: 4\n  c: 3', {
      indent: '2',
      sortKeys: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a:\n  c: 3\n  d: 4\nz: 1');
  });

  it('respects 4-space indentation', async () => {
    const result = await yamlFormatterTool.run('parent:\n  child: true', {
      indent: '4',
      sortKeys: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('parent:\n    child: true');
  });

  it('returns an error on invalid YAML', async () => {
    const result = await yamlFormatterTool.run('a: [unclosed', {
      indent: '2',
      sortKeys: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse YAML:/);
  });
});
