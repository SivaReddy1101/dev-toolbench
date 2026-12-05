import { describe, expect, it } from 'vitest';
import lineNumberingTool from './line-numbering';

describe('line-numbering', () => {
  it('adds line numbers starting at custom index', async () => {
    const result = await lineNumberingTool.run('alpha\nbeta\ngamma', {
      action: 'add',
      startAt: 10,
      separator: ') ',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('10) alpha\n11) beta\n12) gamma');
  });

  it('removes line numbers with matching separator', async () => {
    const result = await lineNumberingTool.run('1. first\n2. second', {
      action: 'remove',
      startAt: 1,
      separator: '. ',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('first\nsecond');
  });

  it('handles empty input', async () => {
    const result = await lineNumberingTool.run('', {
      action: 'add',
      startAt: 1,
      separator: '. ',
    });

    expect(result.output).toBe('');
  });
});
