import { describe, expect, it } from 'vitest';
import textRepeaterTool from './text-repeater';

describe('text-repeater', () => {
  it('repeats text N times with separator', async () => {
    const result = await textRepeaterTool.run('ha', {
      count: 3,
      separator: '-',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('ha-ha-ha');
  });

  it('supports \\n escape sequence in separator', async () => {
    const result = await textRepeaterTool.run('line', {
      count: 2,
      separator: '\\n',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('line\nline');
  });

  it('returns an error when count is out of range', async () => {
    const result = await textRepeaterTool.run('test', {
      count: 0,
      separator: '',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/between 1 and 10,000/);
  });
});
