import { describe, expect, it } from 'vitest';
import ts from './formatters/typescript-formatter';
import scss from './formatters/scss-less-formatter';
import md from './formatters/markdown-formatter';
import php from './formatters/php-formatter';
import java from './formatters/java-formatter';
import py from './formatters/python-formatter';
import cs from './formatters/csharp-formatter';
import { getDefaultOptions } from './types';

const run = (tool: typeof ts, input: string, extra = {}) => tool.run(input, { ...getDefaultOptions(tool), ...extra });

describe('extra formatters', () => {
  it('formats TypeScript', async () => {
    const r = await run(ts, 'const a:number=1;function f(x:string){return x}');
    expect(r.error).toBeUndefined();
    expect(r.output).toBe("const a: number = 1;\nfunction f(x: string) {\n  return x;\n}\n");
  });
  it('reports TypeScript syntax errors with a location', async () => {
    const r = await run(ts, 'const = ;');
    expect(r.error).toMatch(/\(\d+:\d+\)/);
  });
  it('formats SCSS and LESS', async () => {
    expect((await run(scss, '.a{color:red;&:hover{color:blue}}')).output).toBe('.a {\n  color: red;\n  &:hover {\n    color: blue;\n  }\n}\n');
    expect((await run(scss, '@c:red;.a{color:@c}', { lang: 'less' })).output).toContain('color: @c;');
  });
  it('tidies Markdown tables', async () => {
    const r = await run(md, '|a|b|\n|-|-|\n|long|x|');
    expect(r.output).toBe('| a    | b   |\n| ---- | --- |\n| long | x   |\n');
  });
  it('formats PHP', async () => {
    const r = await run(php, '<?php function f($a){return $a+1;}');
    expect(r.error).toBeUndefined();
    expect(r.output).toContain('function f($a)\n{\n    return $a + 1;\n}');
  });
  it('formats Java', async () => {
    const r = await run(java, 'class A{int f(){return 1;}}');
    expect(r.error).toBeUndefined();
    expect(r.output).toContain('class A {');
    expect(r.output).toContain('return 1;');
  }, 30000);
  it('formats Python with Ruff', async () => {
    const r = await run(py, "def f(a,b = 1):\n  return {'a':a}\n");
    expect(r.error).toBeUndefined();
    expect(r.output).toBe('def f(a, b=1):\n    return {"a": a}\n');
  }, 30000);
  it('re-indents C# with auto-properties kept on one line', async () => {
    const r = await run(cs, 'public class U{public int Id{get;set;}public string G(){if(Id>0){return "{x}";}return "";}}');
    expect(r.output).toBe(
      'public class U\n{\n    public int Id { get; set; }\n    public string G()\n    {\n        if(Id>0)\n        {\n            return "{x}";\n        }\n        return "";\n    }\n}\n',
    );
  });
});
