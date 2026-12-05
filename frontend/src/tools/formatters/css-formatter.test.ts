import { describe, expect, it } from 'vitest';
import cssFormatterTool from './css-formatter';

describe('css-formatter', () => {
  it('formats minified CSS with indentation', async () => {
    const result = await cssFormatterTool.run(
      'body{margin:0;padding:10px}.btn{color:red}',
      { mode: 'format', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      [
        'body {',
        '  margin: 0;',
        '  padding: 10px;',
        '}',
        '.btn {',
        '  color: red;',
        '}',
      ].join('\n'),
    );
  });

  it('minifies CSS and strips comments', async () => {
    const result = await cssFormatterTool.run(
      '/* header */\nbody {\n  margin: 0;\n  color: #333;\n}',
      { mode: 'minify', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('body{margin:0;color:#333}');
  });

  it('handles empty input', async () => {
    const result = await cssFormatterTool.run('', { mode: 'format', indent: '2' });
    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
