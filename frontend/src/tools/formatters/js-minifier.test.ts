import { describe, expect, it } from 'vitest';
import jsMinifierTool from './js-minifier';

describe('js-minifier', () => {
  it('minifies JS while preserving strings and regexes', async () => {
    const code = `
      // greeting helper
      function greet(name) {
        const msg = "hello // not a comment";
        const re = /foo\\s+bar/gi;
        /* block comment */
        return msg + " " + name + re.test(name);
      }
    `;
    const result = await jsMinifierTool.run(code, { mode: 'minify', indent: '2' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('"hello // not a comment"');
    expect(result.output).toContain('/foo\\s+bar/gi');
    expect(result.output).not.toContain('greeting helper');
    expect(result.output).not.toContain('block comment');
  });

  it('formats minified JS with brace indentation', async () => {
    const result = await jsMinifierTool.run('function add(a,b){return a+b;}', {
      mode: 'format',
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('{\n  return a+b;\n}');
  });

  it('handles empty input', async () => {
    const result = await jsMinifierTool.run('  ', { mode: 'minify', indent: '2' });
    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
