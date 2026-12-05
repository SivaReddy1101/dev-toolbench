import { describe, expect, it } from 'vitest';
import wordCounterTool from './word-counter';

describe('word-counter', () => {
  it('counts words, characters, sentences, paragraphs, lines, bytes, and reading time', async () => {
    const input = 'Hello world. How are you?\n\nSecond paragraph!';
    const result = await wordCounterTool.run(input, {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Words:                       7');
    expect(result.output).toContain('Sentences:                   3');
    expect(result.output).toContain('Paragraphs:                  2');
    expect(result.output).toContain('Lines:                       3');
    expect(result.output).toContain('Reading time (200 wpm):      3 sec');
  });

  it('handles empty and whitespace-only input', async () => {
    const emptyResult = await wordCounterTool.run('', {});
    expect(emptyResult.output).toBe('');

    const spaceResult = await wordCounterTool.run('   ', {});
    expect(spaceResult.output).toContain('Words:                       0');
    expect(spaceResult.output).toContain('Characters (with spaces):    3');
    expect(spaceResult.output).toContain('Characters (no spaces):      0');
  });
});
