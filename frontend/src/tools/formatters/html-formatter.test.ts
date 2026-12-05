import { describe, expect, it } from 'vitest';
import htmlFormatterTool from './html-formatter';

describe('html-formatter', () => {
  it('formats nested HTML and preserves void tags without extra indent', async () => {
    const result = await htmlFormatterTool.run(
      '<div><p>Hello</p><br><img src="a.png"><input type="text"><meta charset="utf-8"><link rel="stylesheet" href="a.css"></div>',
      { mode: 'format', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      [
        '<div>',
        '  <p>',
        '    Hello',
        '  </p>',
        '  <br>',
        '  <img src="a.png">',
        '  <input type="text">',
        '  <meta charset="utf-8">',
        '  <link rel="stylesheet" href="a.css">',
        '</div>',
      ].join('\n'),
    );
  });

  it('minifies HTML and strips comments', async () => {
    const result = await htmlFormatterTool.run(
      '<div>\n  <!-- comment -->\n  <p>Hello</p>\n</div>',
      { mode: 'minify', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('<div><p>Hello</p></div>');
  });

  it('handles empty input gracefully', async () => {
    const result = await htmlFormatterTool.run('   ', {
      mode: 'format',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
