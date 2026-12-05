import { describe, expect, it } from 'vitest';
import jsonToPhpTool from './json-to-php';

describe('json-to-php', () => {
  it('converts JSON to PHP short array syntax', async () => {
    const result = await jsonToPhpTool.run(
      '{"name":"O\'Reilly","active":true,"tags":["a","b"]}',
      { syntax: 'short', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      [
        '[',
        "  'name' => 'O\\'Reilly',",
        '  \'active\' => true,',
        "  'tags' => [",
        "    'a',",
        "    'b'",
        '  ]',
        '];',
      ].join('\n'),
    );
  });

  it('converts JSON to PHP classic array() syntax', async () => {
    const result = await jsonToPhpTool.run('{"id":1}', {
      syntax: 'long',
      indent: '4',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe("array(\n    'id' => 1\n);");
  });

  it('returns an error on invalid JSON', async () => {
    const result = await jsonToPhpTool.run('{bad}', {
      syntax: 'short',
      indent: '4',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON:/);
  });
});
