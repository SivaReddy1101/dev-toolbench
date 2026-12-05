import { describe, it, expect } from 'vitest';
import tool from './csv-json-to-markdown';
import { getDefaultOptions } from '../types';

describe('csv-json-to-markdown', () => {
  it('converts a JSON array to a Markdown table', () => {
    const input = JSON.stringify([
      { name: 'Alice', role: 'Admin' },
      { name: 'Bob', role: 'User' },
    ]);
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('| name  | role  |');
    expect(res.output).toContain('| Alice | Admin |');
  });

  it('converts CSV with right alignment', () => {
    const res = tool.run('item,qty\nApple,10', {
      ...getDefaultOptions(tool),
      alignment: 'right',
      padColumns: false,
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('| item | qty |\n| --: | --: |\n| Apple | 10 |');
  });

  it('returns an error for invalid JSON or empty input', () => {
    const empty = tool.run('', getDefaultOptions(tool));
    expect(empty.error).toBeDefined();

    const badJson = tool.run('{not an array}', getDefaultOptions(tool));
    expect(badJson.error).toBeDefined();
  });
});
