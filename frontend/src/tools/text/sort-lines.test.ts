import { describe, expect, it } from 'vitest';
import sortLinesTool from './sort-lines';

describe('sort-lines', () => {
  it('sorts lines numerically', async () => {
    const result = await sortLinesTool.run('10\n2\n100\n1', {
      order: 'numeric',
      caseSensitive: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('1\n2\n10\n100');
  });

  it('sorts lines by length descending', async () => {
    const result = await sortLinesTool.run('a\nccc\nbb', {
      order: 'length-desc',
      caseSensitive: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('ccc\nbb\na');
  });

  it('handles empty input', async () => {
    const result = await sortLinesTool.run('', {
      order: 'asc',
      caseSensitive: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });

  it('sorts naturally, by IP and by column, and can dedupe', async () => {
    const nat = await sortLinesTool.run('file10\nfile2\nfile1', { order: 'natural', caseSensitive: false });
    expect(nat.output).toBe('file1\nfile2\nfile10');
    const ip = await sortLinesTool.run('10.0.0.10\n10.0.0.9\n2.1.1.1', { order: 'ip' });
    expect(ip.output).toBe('2.1.1.1\n10.0.0.9\n10.0.0.10');
    const col = await sortLinesTool.run('x,3\ny,1\nz,2', { order: 'numeric', column: 2, delimiter: ',' });
    expect(col.output).toBe('y,1\nz,2\nx,3');
    const uniq = await sortLinesTool.run('b\na\nb', { order: 'asc', unique: true });
    expect(uniq.output).toBe('a\nb');
  });
});
