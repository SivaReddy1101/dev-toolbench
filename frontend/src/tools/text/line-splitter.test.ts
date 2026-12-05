import { describe, expect, it } from 'vitest';
import lineSplitterTool from './line-splitter';

describe('line-splitter', () => {
  it('splits text by delimiter into lines', async () => {
    const result = await lineSplitterTool.run('a,b,c', {
      mode: 'split',
      delimiter: ',',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a\nb\nc');
  });

  it('joins lines with delimiter', async () => {
    const result = await lineSplitterTool.run('a\nb\nc', {
      mode: 'join',
      delimiter: ' | ',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a | b | c');
  });

  it('handles empty input', async () => {
    const result = await lineSplitterTool.run('', {
      mode: 'split',
      delimiter: ',',
    });

    expect(result.output).toBe('');
  });
});
