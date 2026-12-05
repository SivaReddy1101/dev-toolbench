import { describe, expect, it } from 'vitest';
import jsonlToArrayTool from './jsonl-to-array';

describe('jsonl-to-array', () => {
  it('converts JSONL to a JSON array', async () => {
    const input = '{"id":1}\n{"id":2}\n\n{"id":3}';
    const result = await jsonlToArrayTool.run(input, {
      mode: 'jsonl-to-array',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(JSON.parse(result.output)).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
  });

  it('converts a JSON array to JSONL', async () => {
    const result = await jsonlToArrayTool.run('[{"a":1},{"b":2}]', {
      mode: 'array-to-jsonl',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('{"a":1}\n{"b":2}');
  });

  it('reports line number for invalid JSONL line', async () => {
    const result = await jsonlToArrayTool.run('{"id":1}\n{bad}\n{"id":3}', {
      mode: 'jsonl-to-array',
      indent: '2',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Invalid JSON at line 2:/);
  });
});
