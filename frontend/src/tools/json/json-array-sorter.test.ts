import { describe, expect, it } from 'vitest';
import jsonArraySorterTool from './json-array-sorter';

describe('json-array-sorter', () => {
  it('sorts an array of objects by sortKey', async () => {
    const input = JSON.stringify([
      { name: 'Charlie', age: 35 },
      { name: 'Alice', age: 25 },
      { name: 'Bob', age: 30 },
    ]);

    const result = await jsonArraySorterTool.run(input, {
      sortKey: 'age',
      order: 'asc',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(JSON.parse(result.output).map((x: { name: string }) => x.name)).toEqual([
      'Alice',
      'Bob',
      'Charlie',
    ]);
  });

  it('sorts primitive values descending', async () => {
    const result = await jsonArraySorterTool.run('[3, 1, 10, 2]', {
      sortKey: '',
      order: 'desc',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(JSON.parse(result.output)).toEqual([10, 3, 2, 1]);
  });

  it('returns an error when input is not an array', async () => {
    const result = await jsonArraySorterTool.run('{"a": 1}', {
      sortKey: '',
      order: 'asc',
      indent: '2',
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Input JSON must be an array.');
  });
});
