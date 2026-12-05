import { describe, expect, it } from 'vitest';
import listToCodeTool from './list-to-code';

describe('list-to-code', () => {
  it('converts lines into a SQL IN list with escaped single quotes', async () => {
    const result = await listToCodeTool.run("alice\nbob\no'connor", {
      format: 'sql',
      trimLines: true,
      ignoreEmpty: true,
      detectNumbers: false,
      multiline: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe("IN ('alice', 'bob', 'o''connor')");
  });

  it('converts numeric lines to unquoted JSON array when detectNumbers is enabled', async () => {
    const result = await listToCodeTool.run('1\n2\n3.5', {
      format: 'json',
      trimLines: true,
      ignoreEmpty: true,
      detectNumbers: true,
      multiline: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('[1, 2, 3.5]');
  });

  it('returns empty output for blank input', async () => {
    const result = await listToCodeTool.run('   \n  ', {
      format: 'js',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
