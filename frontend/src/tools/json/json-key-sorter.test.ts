import { describe, expect, it } from 'vitest';
import jsonKeySorterTool from './json-key-sorter';

describe('json-key-sorter', () => {
  it('recursively sorts JSON keys ascending and descending', async () => {
    const input = '{"z":1,"a":{"d":2,"c":3}}';

    const asc = await jsonKeySorterTool.run(input, { order: 'asc', indent: '2' });
    expect(asc.error).toBeUndefined();
    expect(asc.output).toBe(
      '{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "z": 1\n}',
    );

    const desc = await jsonKeySorterTool.run(input, { order: 'desc', indent: '2' });
    expect(desc.error).toBeUndefined();
    expect(desc.output).toBe(
      '{\n  "z": 1,\n  "a": {\n    "d": 2,\n    "c": 3\n  }\n}',
    );
  });

  it('returns an error on invalid JSON', async () => {
    const result = await jsonKeySorterTool.run('{bad json}', {
      order: 'asc',
      indent: '2',
    });
    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON:/);
  });
});
