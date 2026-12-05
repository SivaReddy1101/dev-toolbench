import { describe, expect, it } from 'vitest';
import reverseTextTool from './reverse-text';

describe('reverse-text', () => {
  it('reverses characters including unicode', async () => {
    const result = await reverseTextTool.run('hello 👋', { mode: 'chars' });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('👋 olleh');
  });

  it('reverses words and lines', async () => {
    const wordsResult = await reverseTextTool.run('one two three', { mode: 'words' });
    expect(wordsResult.output).toBe('three two one');

    const linesResult = await reverseTextTool.run('first\nsecond\nthird', { mode: 'lines' });
    expect(linesResult.output).toBe('third\nsecond\nfirst');
  });

  it('handles empty input', async () => {
    const result = await reverseTextTool.run('', { mode: 'chars' });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
