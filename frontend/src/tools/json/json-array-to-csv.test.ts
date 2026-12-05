import { describe, expect, it } from 'vitest';
import jsonArrayToCsvTool from './json-array-to-csv';

describe('json-array-to-csv', () => {
  const sample = JSON.stringify([
    { id: 1, name: 'Alice, Bob', role: 'admin' },
    { id: 2, name: 'Charlie' },
  ]);

  it('converts a JSON array of objects to CSV', async () => {
    const result = await jsonArrayToCsvTool.run(sample, {
      format: 'csv',
      delimiter: ',',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      ['id,name,role', '1,"Alice, Bob",admin', '2,Charlie,'].join('\n'),
    );
  });

  it('converts a JSON array of objects to a Markdown table', async () => {
    const result = await jsonArrayToCsvTool.run(sample, {
      format: 'markdown',
      delimiter: ',',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      [
        '| id | name | role |',
        '| --- | --- | --- |',
        '| 1 | Alice, Bob | admin |',
        '| 2 | Charlie |  |',
      ].join('\n'),
    );
  });

  it('returns an error if input is not an array of objects', async () => {
    const result = await jsonArrayToCsvTool.run('[1, 2, 3]', {
      format: 'csv',
      delimiter: ',',
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Item at index 0 must be a JSON object.');
  });
});
