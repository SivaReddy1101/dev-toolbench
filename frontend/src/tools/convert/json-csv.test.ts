import { describe, it, expect } from 'vitest';
import tool from './json-csv';
import { getDefaultOptions } from '../types';

describe('json-csv', () => {
  it('converts a JSON array of objects to CSV', () => {
    const input = JSON.stringify([
      { name: 'Alice', age: 30, note: 'hello, world' },
      { name: 'Bob', age: 25, note: 'say "hi"' },
    ]);
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('name,age,note\nAlice,30,"hello, world"\nBob,25,"say ""hi"""');
  });

  it('converts CSV to JSON with custom delimiter', () => {
    const input = 'name;age\nAlice;30\nBob;25';
    const res = tool.run(input, {
      ...getDefaultOptions(tool),
      mode: 'csv-to-json',
      delimiter: ';',
    });
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual([
      { name: 'Alice', age: '30' },
      { name: 'Bob', age: '25' },
    ]);
  });

  it('returns an error for non-array JSON or empty input', () => {
    const empty = tool.run('   ', getDefaultOptions(tool));
    expect(empty.error).toBeDefined();

    const nonArray = tool.run('{"a":1}', getDefaultOptions(tool));
    expect(nonArray.error).toBeDefined();
    expect(nonArray.output).toBe('');
  });
});
