import { describe, expect, it } from 'vitest';
import textDelimiterTool from './text-delimiter';

describe('text-delimiter', () => {
  it('wraps each line with prefix/suffix and joins with separator', async () => {
    const result = await textDelimiterTool.run('alice\nbob\n\ncharlie', {
      prefix: "'",
      suffix: "'",
      separator: ', ',
      ignoreEmpty: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe("'alice', 'bob', 'charlie'");
  });

  it('handles empty input', async () => {
    const result = await textDelimiterTool.run('', {
      prefix: '"',
      suffix: '"',
      separator: ', ',
      ignoreEmpty: true,
    });

    expect(result.output).toBe('');
  });

  it('re-quotes a comma-separated, already quoted list', async () => {
    const result = await textDelimiterTool.run("'a','b', 'c'", {
      inputSplit: 'auto',
      prefix: '"',
      suffix: '"',
      separator: ',\n',
      perLine: 0,
      stripQuotes: true,
      trim: true,
      ignoreEmpty: true,
      deduplicate: false,
    });
    expect(result.output).toBe('"a",\n"b",\n"c"');
  });
});
