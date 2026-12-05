import { describe, expect, it } from 'vitest';
import xmlFormatterTool from './xml-formatter';

describe('xml-formatter', () => {
  it('formats valid XML with indentation', async () => {
    const result = await xmlFormatterTool.run(
      '<root><user id="1"><name>Alice</name></user></root>',
      { mode: 'format', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('<root>');
    expect(result.output).toContain('  <user id="1">');
    expect(result.output).toContain('    <name>Alice</name>');
  });

  it('minifies valid XML', async () => {
    const result = await xmlFormatterTool.run(
      '<root>\n  <user id="1">\n    <name>Alice</name>\n  </user>\n</root>',
      { mode: 'minify', indent: '2' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('<root><user id="1"><name>Alice</name></user></root>');
  });

  it('returns an error with line and column for invalid XML', async () => {
    const result = await xmlFormatterTool.run('<root><unclosed></root>', {
      mode: 'format',
      indent: '2',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Invalid XML at line \d+, column \d+:/);
  });
});
