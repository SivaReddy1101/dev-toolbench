import { describe, it, expect } from 'vitest';
import tool from './php-parser';
import { getDefaultOptions } from '../types';

describe('php-parser', () => {
  it('parses PHP print_r() output to JSON', () => {
    const input = `
Array
(
    [name] => Alice
    [scores] => Array
        (
            [0] => 10
            [1] => 20
        )
    [meta] => stdClass Object
        (
            [role] => admin
        )
)
`;
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({
      name: 'Alice',
      scores: ['10', '20'],
      meta: { role: 'admin' },
    });
  });

  it('parses PHP var_dump() output with typed values to JSON', () => {
    const input = `
array(4) {
  ["name"]=>
  string(5) "Alice"
  ["age"]=>
  int(30)
  ["active"]=>
  bool(true)
  ["extra"]=>
  NULL
}
`;
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({
      name: 'Alice',
      age: 30,
      active: true,
      extra: null,
    });
  });

  it('returns an error for invalid PHP output', () => {
    const res = tool.run('not valid php output', getDefaultOptions(tool));
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
