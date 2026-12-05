import { describe, expect, it } from 'vitest';
import textChunkerTool from './text-chunker';

describe('text-chunker', () => {
  it('splits text into overlapping chunks using separator', async () => {
    const input = ['Alpha paragraph.', 'Bravo paragraph.', 'Charlie paragraph.', 'Delta paragraph.'].join(
      '\n\n',
    );
    const result = await textChunkerTool.run(input, {
      chunkSize: 36,
      overlap: 18,
      separator: '\\n\\n',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('--- Chunk 1/');
    expect(result.output).toContain('Alpha paragraph.');
    expect(result.output).toContain('Delta paragraph.');
    expect(result.info).toContain('chunks');
  });

  it('splits fixed-size windows with overlap when separator is empty', async () => {
    const result = await textChunkerTool.run('ABCDEFGHIJ', {
      chunkSize: 4,
      overlap: 1,
      separator: '',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('ABCD');
    expect(result.output).toContain('DEFG');
    expect(result.output).toContain('GHIJ');
  });

  it('returns an error when overlap is >= chunkSize', async () => {
    const result = await textChunkerTool.run('Some sample text to chunk.', {
      chunkSize: 20,
      overlap: 20,
      separator: ' ',
    });

    expect(result.output).toBe('');
    expect(result.error).toContain('Overlap must be 0 or greater');
  });
});
