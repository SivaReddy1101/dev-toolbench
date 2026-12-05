import { describe, expect, it } from 'vitest';
import loremIpsumTool from './lorem-ipsum';

describe('lorem-ipsum', () => {
  it('generates paragraphs, sentences, and words', async () => {
    const paragraphs = await loremIpsumTool.run('', {
      unit: 'paragraphs',
      count: 2,
      startWithClassic: true,
    });
    expect(paragraphs.error).toBeUndefined();
    expect(paragraphs.output.startsWith('Lorem ipsum dolor sit amet')).toBe(true);
    expect(paragraphs.output.split('\n\n')).toHaveLength(2);

    const words = await loremIpsumTool.run('', {
      unit: 'words',
      count: 5,
      startWithClassic: true,
    });
    expect(words.output.split(' ')).toHaveLength(5);
  });

  it('returns an error when count is out of range', async () => {
    const result = await loremIpsumTool.run('', {
      unit: 'sentences',
      count: 0,
      startWithClassic: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/between 1 and 100/);
  });
});
