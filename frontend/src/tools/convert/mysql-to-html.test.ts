import { describe, it, expect } from 'vitest';
import tool from './mysql-to-html';
import { getDefaultOptions } from '../types';

describe('mysql-to-html', () => {
  it('converts MySQL CLI ASCII table output to HTML table', () => {
    const input = [
      '+----+---------+',
      '| id | name    |',
      '+----+---------+',
      '|  1 | Alice   |',
      '|  2 | Bob <3  |',
      '+----+---------+',
      '2 rows in set (0.00 sec)',
    ].join('\n');

    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<th>id</th>');
    expect(res.output).toContain('<th>name</th>');
    expect(res.output).toContain('<td>1</td>');
    expect(res.output).toContain('<td>Bob &lt;3</td>');
  });

  it('returns an error for non-table input', () => {
    const res = tool.run('SELECT * FROM users;', getDefaultOptions(tool));
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
